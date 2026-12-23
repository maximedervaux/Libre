"""What a Maestro flow cannot do by itself on the phone: it asks here, over HTTP."""

import http.server
import subprocess

LOCKED = "dumpsys activity activities | grep -iq KeyguardShowing=true"
TYPE_CODE = f"input text 1234; input keyevent KEYCODE_ENTER; sleep 2; ! {LOCKED}"

ACTIONS = {
    # A swipe from the top of the screen does not always open them.
    "/notifications": "cmd statusbar expand-notifications",
    # A code, asked as soon as the screen turns off: without one, the emulator does not lock.
    "/code": "locksettings set-pin 1234 && settings put secure lock_screen_lock_after_timeout 0",
    "/sans-code": "locksettings clear --old 1234",
    "/verrouiller": f"input keyevent KEYCODE_SLEEP; sleep 2; input keyevent KEYCODE_WAKEUP; sleep 1; {LOCKED}",
    # The code screen is already open.
    "/taper": TYPE_CODE,
    # Not with a button of the app.
    "/deverrouiller": f"wm dismiss-keyguard; sleep 2; {TYPE_CODE}",
    # Android stops the app during the night, screen off: the system still remembers its screen.
    "/tuer": "input keyevent KEYCODE_SLEEP; sleep 2; old=$(pidof app.libre); su 0 kill -9 $old;"
    f' sleep 2; input keyevent KEYCODE_WAKEUP; sleep 5; [ "$(pidof app.libre)" != "$old" ] && {LOCKED}',
    # As Android does when it needs memory: only once the app has left the screen, hence the wait.
    "/fermer": "for i in 1 2 3 4 5 6 7 8 9 10; do am kill app.libre; sleep 1;"
    " pidof app.libre > /dev/null || exit 0; done; exit 1",
}


class Phone(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        command = ACTIONS.get(self.path)
        done = command is not None and subprocess.run(["adb", "shell", command]).returncode == 0
        if not done:  # in the log of the CI
            subprocess.run(["adb", "shell", "dumpsys activity activities | grep -i keyguard"])
        self.send_response(200 if done else 500)
        self.send_header("Content-Length", "0")
        self.end_headers()


http.server.HTTPServer(("127.0.0.1", 8123), Phone).serve_forever()
