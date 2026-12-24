import downloadBlob from "../../libraries/common/cs/download-blob.js";

export default async ({ addon, console, msg }) => {
  let recordElem;
  let recordText;
  let recordIcon;

  let isRecording = false;
  let isWaitingForFlag = false;
  let waitingForFlagFunc = null;
  let abortController = null;
  let stopSignFunc = null;
  let recordBuffer = [];
  let recorder;
  let timeout;

  const mimeType = [
    "video/webm; codecs=vp9",
    "video/webm",
    "video/mp4",
  ].find((i) => MediaRecorder.isTypeSupported(i));

  if (!mimeType) {
    throw new Error("No supported recording format found.");
  }

  const fileExtension = mimeType.split(";")[0].split("/")[1];

  // Create icons
  const createIcon = (type) => {
    const ns = "http://www.w3.org/2000/svg";

    // Green flag
    if (type === "flag") {
      const img = document.createElement("img");
      img.src = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmZmZmYiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBjbGFzcz0ibHVjaWRlIGx1Y2lkZS1mbGFnIHByZXZpZXctaWNvbiI+PHBhdGggZD0iTTQgMjJWNGExIDEgMCAwIDEgLjQtLjhBNiA2IDAgMCAxIDggMmMzIDAgNSAyIDcuMzMzIDJxMiAwIDMuMDY3LS44QTEgMSAwIDAgMSAyMCA0djEwYTEgMSAwIDAgMS0uNC44QTYgNiAwIDAgMSAxNiAxNmMtMyAwLTUtMi04LTJhNiA2IDAgMCAwLTQgMS41MjgiLz48L3N2Zz4=";
      img.alt = "";
      img.draggable = false;
      img.className = "preview-icon";
      img.style.width = "24px";
      img.style.height = "24px";
      img.style.filter = "brightness(0) invert(1)";
      img.style.flexShrink = "0";
      return img;
    }

    const svg = document.createElementNS(ns, "svg");

    svg.setAttribute("width", "24");
    svg.setAttribute("height", "24");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "#FFFFFF");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.classList.add("preview-icon");

    if (type === "camera") {
      const body = document.createElementNS(ns, "path");
      body.setAttribute(
        "d",
        "M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"
      );

      const lens = document.createElementNS(ns, "circle");
      lens.setAttribute("cx", "12");
      lens.setAttribute("cy", "13");
      lens.setAttribute("r", "3");

      svg.appendChild(body);
      svg.appendChild(lens);
    }

    if (type === "hourglass") {
      const paths = [
        "M5 22h14",
        "M5 2h14",
        "M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22",
        "M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2",
      ];

      paths.forEach((d) => {
        const path = document.createElementNS(ns, "path");
        path.setAttribute("d", d);
        svg.appendChild(path);
      });
    }

    return svg;
  };

  // Update button icon and text independently
  const setButtonState = (text, icon) => {
    if (!recordElem) return;

    recordText.textContent = text;

    if (recordIcon?.dataset.icon !== icon) {
      const newIcon = createIcon(icon);
      newIcon.dataset.icon = icon;

      if (recordIcon) {
        recordIcon.replaceWith(newIcon);
      } else {
        recordElem.prepend(newIcon);
      }

      recordIcon = newIcon;
    }
  };

  while (true) {
    const elem = await addon.tab.waitForElement(
      'div[class*="menu-bar_file-group"] > div:last-child:not(.sa-record)',
      {
        markAsSeen: true,
        reduxEvents: [
          "scratch-gui/mode/SET_PLAYER",
          "fontsLoaded/SET_FONTS_LOADED",
          "scratch-gui/locales/SELECT_LOCALE",
        ],
      }
    );

    const getOptions = () => {
      const { backdrop, container, content, closeButton, remove } =
        addon.tab.createModal(msg("option-title"), {
          isOpen: true,
          useEditorClasses: true,
        });

      container.classList.add("mediaRecorderPopup");
      content.classList.add("mediaRecorderPopupContent");

      content.appendChild(
        Object.assign(document.createElement("p"), {
          textContent: msg("record-description", {
            extension: `.${fileExtension}`,
          }),
          className: "recordOptionDescription",
        })
      );

      // Seconds
      const recordOptionSeconds = document.createElement("p");

      const recordOptionSecondsInput = Object.assign(
        document.createElement("input"),
        {
          type: "number",
          min: 1,
          max: 600,
          defaultValue: 30,
          id: "recordOptionSecondsInput",
          className: addon.tab.scratchClass(
            "prompt_variable-name-text-input"
          ),
        }
      );

      const recordOptionSecondsLabel = Object.assign(
        document.createElement("label"),
        {
          htmlFor: "recordOptionSecondsInput",
          textContent: msg("record-duration"),
        }
      );

      recordOptionSeconds.appendChild(recordOptionSecondsLabel);
      recordOptionSeconds.appendChild(recordOptionSecondsInput);
      content.appendChild(recordOptionSeconds);

      // Delay
      const recordOptionDelay = document.createElement("p");

      const recordOptionDelayInput = Object.assign(
        document.createElement("input"),
        {
          type: "number",
          min: 0,
          max: 600,
          defaultValue: 0,
          id: "recordOptionDelayInput",
          className: addon.tab.scratchClass(
            "prompt_variable-name-text-input"
          ),
        }
      );

      const recordOptionDelayLabel = Object.assign(
        document.createElement("label"),
        {
          htmlFor: "recordOptionDelayInput",
          textContent: msg("start-delay"),
        }
      );

      recordOptionDelay.appendChild(recordOptionDelayLabel);
      recordOptionDelay.appendChild(recordOptionDelayInput);
      content.appendChild(recordOptionDelay);

      // Audio
      const recordOptionAudio = Object.assign(
        document.createElement("p"),
        {
          className: "mediaRecorderPopupOption",
        }
      );

      const recordOptionAudioInput = Object.assign(
        document.createElement("input"),
        {
          type: "checkbox",
          defaultChecked: true,
          id: "recordOptionAudioInput",
        }
      );

      const recordOptionAudioLabel = Object.assign(
        document.createElement("label"),
        {
          htmlFor: "recordOptionAudioInput",
          textContent: msg("record-audio"),
          title: msg("record-audio-description"),
        }
      );

      recordOptionAudio.appendChild(recordOptionAudioInput);
      recordOptionAudio.appendChild(recordOptionAudioLabel);
      content.appendChild(recordOptionAudio);

      // Mic
      const recordOptionMic = Object.assign(
        document.createElement("p"),
        {
          className: "mediaRecorderPopupOption",
        }
      );

      const recordOptionMicInput = Object.assign(
        document.createElement("input"),
        {
          type: "checkbox",
          defaultChecked: false,
          id: "recordOptionMicInput",
        }
      );

      const recordOptionMicLabel = Object.assign(
        document.createElement("label"),
        {
          htmlFor: "recordOptionMicInput",
          textContent: msg("record-mic"),
        }
      );

      recordOptionMic.appendChild(recordOptionMicInput);
      recordOptionMic.appendChild(recordOptionMicLabel);
      content.appendChild(recordOptionMic);

      // Green flag
      const recordOptionFlag = Object.assign(
        document.createElement("p"),
        {
          className: "mediaRecorderPopupOption",
        }
      );

      const recordOptionFlagInput = Object.assign(
        document.createElement("input"),
        {
          type: "checkbox",
          defaultChecked: true,
          id: "recordOptionFlagInput",
        }
      );

      const recordOptionFlagLabel = Object.assign(
        document.createElement("label"),
        {
          htmlFor: "recordOptionFlagInput",
          textContent: msg("record-after-flag"),
        }
      );

      recordOptionFlag.appendChild(recordOptionFlagInput);
      recordOptionFlag.appendChild(recordOptionFlagLabel);
      content.appendChild(recordOptionFlag);

      // Stop sign
      const recordOptionStop = Object.assign(
        document.createElement("p"),
        {
          className: "mediaRecorderPopupOption",
        }
      );

      const recordOptionStopInput = Object.assign(
        document.createElement("input"),
        {
          type: "checkbox",
          defaultChecked: true,
          id: "recordOptionStopInput",
        }
      );

      const recordOptionStopLabel = Object.assign(
        document.createElement("label"),
        {
          htmlFor: "recordOptionStopInput",
          textContent: msg("record-until-stop"),
        }
      );

      recordOptionFlagInput.addEventListener("change", () => {
        const disabled = (recordOptionStopInput.disabled =
          !recordOptionFlagInput.checked);

        if (disabled) {
          recordOptionStopLabel.title = msg(
            "record-until-stop-disabled",
            {
              afterFlagOption: msg("record-after-flag"),
            }
          );
        } else {
          recordOptionStopLabel.title = "";
        }
      });

      recordOptionStop.appendChild(recordOptionStopInput);
      recordOptionStop.appendChild(recordOptionStopLabel);
      content.appendChild(recordOptionStop);

      let resolvePromise = null;

      const optionPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });

      let handleOptionClose = null;

      backdrop.addEventListener("click", () =>
        handleOptionClose(null)
      );

      closeButton.addEventListener("click", () =>
        handleOptionClose(null)
      );

      handleOptionClose = (value) => {
        resolvePromise(value);
        remove();
      };

      const buttonRow = Object.assign(
        document.createElement("div"),
        {
          className: addon.tab.scratchClass(
            "prompt_button-row",
            { others: "mediaRecorderPopupButtons" }
          ),
        }
      );

      const cancelButton = Object.assign(
        document.createElement("button"),
        {
          textContent: msg("cancel"),
        }
      );

      cancelButton.addEventListener(
        "click",
        () => handleOptionClose(null),
        { once: true }
      );

      buttonRow.appendChild(cancelButton);

      const startButton = Object.assign(
        document.createElement("button"),
        {
          textContent: msg("start"),
          className: addon.tab.scratchClass("prompt_ok-button"),
        }
      );

      startButton.addEventListener(
        "click",
        () =>
          handleOptionClose({
            secs: Number(recordOptionSecondsInput.value),
            delay: Number(recordOptionDelayInput.value),
            audioEnabled: recordOptionAudioInput.checked,
            micEnabled: recordOptionMicInput.checked,
            waitUntilFlag: recordOptionFlagInput.checked,
            useStopSign:
              !recordOptionStopInput.disabled &&
              recordOptionStopInput.checked,
          }),
        { once: true }
      );

      buttonRow.appendChild(startButton);
      content.appendChild(buttonRow);

      return optionPromise;
    };

    // Reset recorder
    const disposeRecorder = () => {
      isRecording = false;

      setButtonState(msg("record"), "camera");

      recordElem.title = "";
      recorder = null;
      recordBuffer = [];

      clearTimeout(timeout);
      timeout = 0;

      if (stopSignFunc) {
        addon.tab.traps.vm.runtime.off(
          "PROJECT_STOP_ALL",
          stopSignFunc
        );

        stopSignFunc = null;
      }
    };

    // Stop recording
    const stopRecording = (force) => {
      if (isWaitingForFlag) {
        addon.tab.traps.vm.runtime.off(
          "PROJECT_START",
          waitingForFlagFunc
        );

        isWaitingForFlag = false;
        waitingForFlagFunc = null;

        abortController.abort();
        abortController = null;

        disposeRecorder();
        return;
      }

      if (
        !isRecording ||
        !recorder ||
        recorder.state === "inactive"
      ) return;

      if (force) {
        disposeRecorder();
      } else {
        recorder.onstop = () => {
          const blob = new Blob(recordBuffer, {
            type: mimeType,
          });

          downloadBlob(
            `${
              addon.tab.redux.state?.preview?.projectInfo?.title ||
              "video"
            }.${fileExtension}`,
            blob
          );

          disposeRecorder();
        };

        recorder.stop();
      }
    };

    // Start recording
    const startRecording = async (opts) => {
      const secs = Math.min(600, Math.max(1, opts.secs));

      recordBuffer = [];
      isRecording = true;

      const vm = addon.tab.traps.vm;
      let micStream;

      // Microphone
      if (opts.micEnabled) {
        try {
          micStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
        } catch (e) {
          if (
            e.name !== "NotAllowedError" &&
            e.name !== "NotFoundError"
          ) throw e;

          opts.micEnabled = false;
        }
      }

      // Wait for green flag
      if (opts.waitUntilFlag) {
        isWaitingForFlag = true;

        setButtonState(
          msg("click-flag"),
          "flag"
        );

        recordElem.title = msg("click-flag-description");

        abortController = new AbortController();

        try {
          await Promise.race([
            new Promise((resolve) => {
              waitingForFlagFunc = () => resolve();

              vm.runtime.once(
                "PROJECT_START",
                waitingForFlagFunc
              );
            }),

            new Promise((_, reject) => {
              abortController.signal.addEventListener(
                "abort",
                () => reject("aborted"),
                { once: true }
              );
            }),
          ]);
        } catch (e) {
          if (e === "aborted" || e?.message === "aborted") {
            return;
          }

          throw e;
        }
      }

      isWaitingForFlag = false;
      waitingForFlagFunc = null;
      abortController = null;

      // Back to camera after green flag
      setButtonState(msg("record"), "camera");
      recordElem.title = "";

      // Create video stream
      const stream = new MediaStream();

      const videoStream =
        vm.runtime.renderer.canvas.captureStream();

      stream.addTrack(videoStream.getVideoTracks()[0]);

      // Audio
      const ctx = new AudioContext();
      const dest = ctx.createMediaStreamDestination();

      if (opts.audioEnabled) {
        const mediaStreamDestination =
          vm.runtime.audioEngine.audioContext
            .createMediaStreamDestination();

        vm.runtime.audioEngine.inputNode.connect(
          mediaStreamDestination
        );

        const audioSource = ctx.createMediaStreamSource(
          mediaStreamDestination.stream
        );

        audioSource.connect(dest);
      }

      if (opts.micEnabled) {
        const micSource = ctx.createMediaStreamSource(
          micStream
        );

        micSource.connect(dest);
      }

      if (opts.audioEnabled || opts.micEnabled) {
        stream.addTrack(dest.stream.getAudioTracks()[0]);
      }

      // Initialize MediaRecorder
      recorder = new MediaRecorder(stream, {
        mimeType,
      });

      recorder.ondataavailable = (e) => {
        recordBuffer.push(e.data);
      };

      recorder.onerror = (e) => {
        console.warn("Recorder error:", e.error);
        stopRecording(true);
      };

      timeout = setTimeout(
        () => stopRecording(false),
        secs * 1000
      );

      if (opts.useStopSign) {
        stopSignFunc = () => stopRecording();

        vm.runtime.once(
          "PROJECT_STOP_ALL",
          stopSignFunc
        );
      }

      // Countdown
      const delay = opts.delay || 0;
      const roundedDelay = Math.floor(delay);

      if (roundedDelay > 0 || delay % 1 > 0) {
        setButtonState(msg("starting-in", {
          secs: roundedDelay || 1,
        }), "hourglass");
      }

      for (let index = 0; index < roundedDelay; index++) {
        setButtonState(
          msg("starting-in", {
            secs: roundedDelay - index,
          }),
          "hourglass"
        );

        await new Promise((resolve) =>
          setTimeout(resolve, 975)
        );
      }

      setTimeout(
        () => {
          if (!recorder || recorder.state !== "inactive") return;

          setButtonState(msg("stop"), "camera");

          recorder.start(1000);
        },
        (delay - roundedDelay) * 1000
      );
    };

    // Create Record button
    if (!recordElem) {
      recordElem = Object.assign(
        document.createElement("div"),
        {
          className: "sa-record " + elem.className,
        }
      );

      recordElem.style.display = "inline-flex";
      recordElem.style.alignItems = "center";
      recordElem.style.gap = "6px";

      recordIcon = createIcon("camera");

      recordText = document.createElement("span");
      recordText.textContent = msg("record");

      recordElem.appendChild(recordIcon);
      recordElem.appendChild(recordText);

      // Button click
      recordElem.addEventListener("click", async () => {
        if (isRecording) {
          stopRecording();
        } else {
          const opts = await getOptions();

          if (!opts) return;

          startRecording(opts);
        }
      });
    }

    elem.parentElement.appendChild(recordElem);
  }
};
