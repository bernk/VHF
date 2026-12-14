# VHF Trainer (Expo)

A port of the VHF radio trainer web app to Expo / React Native, for iPhone. You pick one of ten
Pacific Northwest scenarios (radio check through MAYDAY relay and VTS reporting) and make the
call on a handheld-style radio. Claude answers as the Coast Guard, Victoria Traffic, tug masters,
marinas and bridge tenders, and stations speak their replies out loud. When you finish, Claude grades
your procedure against a checklist and gives you a model call.

Prefer the browser? The original web simulator is in [`web/`](web/) and live at <https://bernk.github.io/VHF/> (bring your own API key).

Built for **Expo SDK 58** (current Expo Go on the App Store).

## Run it in Expo Go (iPhone 15 Pro)

You need Node 20+ on a computer that's on the same Wi-Fi as your phone, and Expo Go from the App Store.

```bash
cd vhf-expo
npm install
cp .env.example .env        # then paste your Anthropic API key into .env
npx expo start
```

Scan the QR code in the terminal with the iPhone **Camera** app. It opens in Expo Go.

- If the phone can't connect (on guest or office Wi-Fi), run `npx expo start --tunnel`.
- After you change `.env`, stop Expo and run `npx expo start` again.
- Credentials: instead of a key in `.env` you can run `ant auth login` (Anthropic's CLI) once on the computer; the server picks that up too. Otherwise create a key at <https://platform.claude.com>.

## Spacebar as push-to-talk

With a hardware keyboard, **hold Space to key the radio and release it to send**, like holding
the PTT button. Space is ignored while a text box has focus, so you can still type transmissions.

This works in the **web version**: run `npx expo start`, press `w`, and use Chrome or Edge
(they have speech recognition built in, so holding Space records your voice).
React Native gets no hardware-key events on iOS, so on an iPhone, an iPad with a keyboard, or
the iOS Simulator the spacebar does nothing. That would need a small custom native module in
a development build.

## How the API key is handled

The app never holds the key. Claude is called from two **Expo Router API routes**
(`src/app/api/radio+api.ts` and `src/app/api/debrief+api.ts`). They run inside the
`npx expo start` dev server on your computer, read `ANTHROPIC_API_KEY` from `.env`, and the phone
calls them over your Wi-Fi. The variable has no `EXPO_PUBLIC_` prefix, so Expo keeps it out of
the phone bundle (checked: the exported iOS bundle has no Anthropic code in it).

The routes accept only a scenario id and the radio log. The prompts are built on the server, so
someone else on your Wi-Fi can't use the routes as a general relay to Claude.

To ship this beyond your own phone, deploy the API routes (for example with EAS Hosting:
`npx eas-cli@latest deploy`), set the key as a server secret there, and set
`EXPO_PUBLIC_API_URL` to the deployed URL. Before you share it publicly, add sign-in or rate
limiting so strangers can't spend your credits.

Model: `claude-opus-5-5`, low effort for radio replies (quick turns) and medium for the debrief.
Replies use structured JSON output. Server-side refusal fallback is on, so if a safety check declines
a message, the API retries it on a fallback model instead of failing.

## Voice: what works in Expo Go, and what needs a development build

| | Expo Go | Development build |
|---|---|---|
| Stations speak (text to speech, `expo-speech`) | Yes | Yes |
| Radio squelch and beep sounds (`expo-audio`) | Yes | Yes |
| **Hold PTT and speak** (`expo-speech-recognition`, Apple's speech recognizer) | **No** | Yes |
| Dictate with the iPhone keyboard's 🎤 key into the text box, then tap TX | Yes | Yes |

Expo Go only contains Expo's own native modules, and no speech-to-text module is among them.
So in Expo Go the PTT button sends whatever is in the text box. Tap the text box under the radio,
press the microphone key on the keyboard, speak your call, then tap **PTT** or **TX**. iOS dictation
is the same Apple recognizer, so accuracy is similar. You just tap instead of holding.

The code already supports true hold-to-talk. When the app runs in a binary that includes
`expo-speech-recognition`, PTT switches to hold-to-talk automatically, with live transcription
and marine words (MAYDAY, Seelonce, niner, station names) passed to the recognizer as hints.

### Getting hold-to-talk on your iPhone

Either option produces your own build of the app with the native module inside:

- **EAS (no Mac needed):** run `npx expo install expo-dev-client` once, then
  `npx eas-cli@latest build --profile development --platform ios` (the `development` profile is in `eas.json`).
  This needs an Apple Developer account ($99/year) to install on a device. Then `npx expo start`
  and open the project from the development build instead of Expo Go.
- **Local (Mac with Xcode):** plug in the phone and run `npx expo run:ios --device`. A free Apple
  ID works, but the app expires after 7 days.

## Project layout

```
src/app/(tabs)/          Practice, Procedures, Phrases, Channels tabs
src/app/session/[id].tsx The radio session: log, briefing, radio panel, debrief
src/app/api/*+api.ts     Server routes that call Claude (run on your computer)
src/server/claude.ts     Prompts, structured output schemas, input validation
src/lib/data.ts          Scenarios, lessons, channels, phrases (ported from the web app)
src/lib/stt.ts           Speech recognition, with the Expo Go fallback
src/lib/tts.ts           Text to speech, with a different iOS voice per station
src/lib/usePttKey.ts     Spacebar push-to-talk (web)
src/components/Radio.tsx LCD, channel keys, PTT, channel picker
scripts/make-sounds.mjs  Generates the squelch and beep WAV files
```

Training aid only. Always follow current official guidance and your ROC(M) course.
