---
title: 'Speech to text for voice agents: 15 services measured in Portuguese'
description: 'Where STT fits in a voice agent, the partial + final pattern, how to hide the latency, and a comparison of 15 speech-to-text services in Brazilian Portuguese.'
pubDate: 2026-12-11
tags: [voice, stt, agents, benchmark]
series: { name: 'Voice agents', order: 1 }
---

A voice agent is, almost always, a chain of three steps:

1. **STT (speech to text):** the user's speech becomes text.
2. **LLM:** the model reads the text, decides and answers (calling tools if needed).
3. **TTS (text to speech):** the answer becomes audio.

This post is about the first one. It sets what the model understands: a transcription error
becomes a wrong request, and no prompt fixes that later.

## Partial and final

An agent's STT has two jobs that pull in opposite directions: showing the text right away, while
the person speaks, and handing the model the most accurate text possible. The usual pattern is to
split them:

- **Partial (interim) result:** fast and rough. It shows up on screen while the person speaks and
  exists only as visual feedback.
- **Final result:** when the utterance ends, the whole audio goes to a more accurate STT. That text
  replaces the partial on screen and is what the model receives.

This way, what the person sees at the end is exactly what the model got.

It is also worth having a **fallback**: a local STT (Whisper, for example) running alongside. If
the main service does not answer within ~2.5 s, or the network is down, the final text comes from
the fallback.

## Who decides the utterance is over

The final result depends on knowing when the person stopped talking (endpointing). There are two
ways:

- **The service decides**, from the silence it detects. It is the simplest, but the threshold is
  theirs. At 500 ms, for example, a pause at a comma already splits the sentence in two.
- **The client decides**, with a local VAD (voice activity detection) such as Silero VAD, and
  sends the closed audio. The threshold becomes tunable, and you can add an end-of-turn detector
  on top.

For an agent, the second usually works better: the silence wait is the main knob between cutting
the person off and taking too long to answer.

## The partial in the browser

In the browser, the partial comes for free with the Web Speech API:

```js
const stt = new webkitSpeechRecognition();
stt.lang = 'pt-BR';
stt.continuous = true; // keeps listening between sentences
stt.interimResults = true; // returns the partial while the person speaks

stt.onresult = (e) => {
  const text = Array.from(e.results)
    .map((r) => r[0].transcript)
    .join('');
  showOnScreen(text); // the model gets the final result, not this one
};

stt.start();
```

Two points from the MDN documentation:

- in Chrome, the audio is sent to a cloud service for recognition, unless you ask for
  `processLocally` with the language pack installed;
- Chrome and Edge have the API; Firefox does not. Without it, the partial can come from the local
  STT.

## Hiding the latency

A local STT on a GPU returns the text in ~0.2 s; a cloud service, in ~0.8 s. To hide part of that
gap, the request to the service goes out at the **start** of the silence, before the VAD closes
the utterance. If the person starts talking again, the request is dropped. With a VAD that waits
~0.4 s of silence, the perceived gap is cut in half, and the dropped requests cost cents per hour.

## Comparison: 15 services in Brazilian Portuguese

To pick the STT for the final result, 15 services were measured under the same conditions:

- 17 utterances in Brazilian Portuguese, 71 s in total: 14 from Common Voice and FLEURS, which
  ship the correct transcription, and 3 sentences with technical terms;
- each utterance sent whole, in one request, as in the final result;
- error as WER (word error rate); time from request to text; price as actually billed;
- November 2026, over a residential connection.

| Service                         | WER (%) | Time, median / worst (s) | US$ per hour |
| ------------------------------- | ------: | ------------------------ | -----------: |
| ElevenLabs Scribe v2            | **2.6** | 1.03 / 2.52              |         0.22 |
| Voxtral Mini Transcribe 3       | **2.6** | 0.89 / 1.64              |         0.19 |
| Grok STT 2.0                    |     3.4 | 0.77 / 1.01              |         0.10 |
| AssemblyAI Universal 3.6 Pro    |     3.4 | **0.59** / 0.94          |         0.30 |
| Qwen3 ASR 1.7B                  |     3.4 | 1.08 / 3.35              |     **0.03** |
| Deepgram Nova 3                 |     4.3 | 0.77 / 0.96              |         0.26 |
| GPT Transcribe                  |     5.2 | 1.23 / 1.94              |         0.30 |
| Voxtral Small Transcribe 3      |     5.2 | 0.93 / 1.57              |         0.22 |
| Gemini 3.5 Transcribe           |     5.2 | 2.54 / 2.89              |         0.28 |
| GPT-4o Mini Transcribe          |     6.9 | 1.06 / 1.44              |         0.09 |
| Nemotron 3.5 Transcribe         |     6.9 | 0.87 / 1.05              |         0.06 |
| Muse Voice Transcribe 1.0       |     7.8 | 2.71 / 4.58              |         0.18 |
| GPT-4o Transcribe               |     9.5 | 1.04 / 1.70              |         0.19 |
| Whisper large-v3-turbo (cloud)  |     9.5 | 0.88 / 1.17              |         0.04 |
| Parakeet Ultra                  |    11.2 | 0.96 / 1.70              |         0.06 |
| _Whisper large-v3-turbo, local_ |   _7.8_ | _0.18_                   |       _free_ |

How to read it:

- **There are 116 words in total**, and each wrong word is worth almost 1 point of WER. So 2.6 and
  3.4 are a tie. The table separates groups, not a winner.
- **The leading group** (2.6–3.4%) makes less than half the errors of local Whisper.
- **Within it, time and price break the tie.** Grok STT 2.0 keeps its worst case close to the
  median and costs US$ 0.10/h; AssemblyAI is the fastest, at three times the price; Qwen3 is the
  cheapest, but swings (worst case of 3.35 s).
- **Almost all of them miss the same utterance:** short, with a proper name and no context. What
  is missing there is information in the audio, not a better model.

## Limits

- 17 utterances separate groups; they do not crown the best service. Measure with the voices and
  the vocabulary of your own use case.
- Read utterances lack the pauses and restarts of a real conversation.
- Prices and models change fast; hence the date.
