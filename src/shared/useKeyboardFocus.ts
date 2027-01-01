import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  type GestureResponderEvent, Keyboard, type NativeScrollEvent, type NativeSyntheticEvent, Platform, type ScrollViewInstance,
  TextInput, type View,
} from 'react-native';
import { centreField } from './centreField';

/** Time for the room made for the keyboard to be laid out. */
const SETTLE_MS = 60;
/** A keyboard that opens this soon after a touch was called by it. */
const TOUCH_MS = 1500;
const CLOSED = { covered: 0, spare: 0 };

/**
 * Keeps the field being typed in view: brought to the middle when the keyboard opens, or when
 * another field is chosen. In the installed Android app the keyboard lies over the screen, which
 * keeps its height; Expo Go makes the screen shorter. So what is covered is measured, never assumed.
 */
export function useKeyboardFocus() {
  const frame = useRef<ComponentRef<typeof View>>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  /** The last touch: where on the screen, how far it was scrolled, and when. */
  const touch = useRef({ y: 0, offset: 0, at: 0 });
  const keyboardTop = useRef<number | null>(null);
  /** False when the keyboard is for a sheet above this screen. */
  const typing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** `covered`: hidden by the keyboard. `spare`: lets the last field reach the middle. */
  const [room, setRoom] = useState(CLOSED);

  function follow() {
    const top = keyboardTop.current;
    if (top === null || !typing.current) return;
    frame.current?.measureInWindow((_x, y, _width, height) => {
      const view = { top: y, bottom: Math.min(y + height, top) };
      // iOS insets the scroll view by itself (`automaticallyAdjustKeyboardInsets`).
      const covered = Platform.OS === 'ios' ? 0 : y + height - view.bottom;
      const spare = Math.max(0, (view.bottom - view.top) / 2);
      setRoom((now) => (now.covered === covered && now.spare === spare ? now : { covered, spare }));
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        TextInput.State.currentlyFocusedInput()?.measureInWindow((_left, fieldTop, _w, fieldHeight) => {
          const field = { top: fieldTop, bottom: fieldTop + fieldHeight };
          const { y: touched, offset: before, at } = touch.current;
          const line = touched + before - offset.current;
          const to = centreField(field, view, offset.current)
            // A long note: its cursor is where it was touched.
            ?? (Date.now() - at < TOUCH_MS ? centreField({ top: line, bottom: line }, view, offset.current) : null);
          if (to !== null) scroll.current?.scrollTo({ y: to });
        });
      }, SETTLE_MS);
    });
  }

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', ({ endCoordinates }) => {
      keyboardTop.current = endCoordinates.screenY;
      follow();
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      keyboardTop.current = null;
      clearTimeout(timer.current);
      setRoom(CLOSED);
    });
    return () => {
      shown.remove();
      hidden.remove();
      clearTimeout(timer.current);
    };
  }, []);

  return {
    room,
    frame: { ref: frame, onLayout: follow },
    scroll: {
      ref: scroll,
      onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        offset.current = nativeEvent.contentOffset.y;
      },
      scrollEventThrottle: 16,
      onTouchEnd: ({ nativeEvent }: GestureResponderEvent) => {
        touch.current = { y: nativeEvent.pageY, offset: offset.current, at: Date.now() };
      },
      onFocus: () => {
        typing.current = true;
        follow();
      },
      onBlur: () => {
        typing.current = false;
      },
    },
  };
}
