// VOIDSLING V — keyboard input: thrust/steer plus the four action keys.
// DOM access is guarded so the file also loads under Node.

export interface Input {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  burst: boolean;
  orbit: boolean;
  echo: boolean;
  restart: boolean;
}

export function emptyInput(): Input {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    burst: false,
    orbit: false,
    echo: false,
    restart: false,
  };
}

export function attachInput(): { input: Input; detach: () => void } {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { input: emptyInput(), detach: () => {} };
  }
  const input = emptyInput();

  const down = (e: KeyboardEvent): void => {
    switch (e.code) {
      case "ArrowUp":
      case "KeyW":
        input.up = true;
        break;
      case "ArrowDown":
      case "KeyS":
        input.down = true;
        break;
      case "ArrowLeft":
      case "KeyA":
        input.left = true;
        break;
      case "ArrowRight":
      case "KeyD":
        input.right = true;
        break;
      case "KeyB":
        if (!e.repeat) input.burst = true;
        break;
      case "KeyO":
        if (!e.repeat) input.orbit = true;
        break;
      case "KeyE":
        if (!e.repeat) input.echo = true;
        break;
      case "KeyR":
        if (!e.repeat) input.restart = true;
        break;
      default:
        break;
    }
  };

  const up = (e: KeyboardEvent): void => {
    switch (e.code) {
      case "ArrowUp":
      case "KeyW":
        input.up = false;
        break;
      case "ArrowDown":
      case "KeyS":
        input.down = false;
        break;
      case "ArrowLeft":
      case "KeyA":
        input.left = false;
        break;
      case "ArrowRight":
      case "KeyD":
        input.right = false;
        break;
      default:
        break;
    }
  };

  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  return {
    input,
    detach: () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    },
  };
}

export function consume(input: Input, key: "burst" | "orbit" | "echo" | "restart"): boolean {
  if (input[key]) {
    input[key] = false;
    return true;
  }
  return false;
}
