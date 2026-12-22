"""What a Maestro flow cannot do by itself on the phone: it asks here, over HTTP."""

import http.server
import subprocess

ACTIONS = {
    # A swipe from the top of the screen does not always open them.
    "/notifications": "cmd statusbar expand-notifications",
    # Off, then on again, once really locked.
    "/verrouiller": "input keyevent KEYCODE_SLEEP; sleep 2; input keyevent KEYCODE_WAKEUP; sleep 1;"
    " dumpsys activity activities | grep -iq KeyguardShowing=true",
    "/deverrouiller": "wm dismiss-keyguard",
    # As Android does when it needs memory: only once the app has left the screen, hence the wait.
    "/fermer": "for i in 1 2 3 4 5 6 7 8 9 10; do am kill app.libre; sleep 1;"
    " pidof app.libre > /dev/null || exit 0; done; exit 1",
}


class Phone(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        command = ACTIONS.get(self.path)
        done = command is not None and subprocess.run(["adb", "shell", command]).returncode == 0
        self.send_response(200 if done else 500)
        self.send_header("Content-Length", "0")
        self.end_headers()


http.server.HTTPServer(("127.0.0.1", 8123), Phone).serve_forever()
