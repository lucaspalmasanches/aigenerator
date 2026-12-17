# CSS Generator with AI

**Live demo:** https://aigenerator-kz3q.vercel.app

Describe an element in plain words ("a blue ball bouncing") and get the HTML and CSS for it, with a live preview. The interface is in Brazilian Portuguese. It started as a DevClub lesson, which I extended with a serverless back end so the API key never reaches the browser.

<p align="center">
  <img src="img/GeradorComIA.PNG" alt="CSS generator: prompt box, generated code and live preview" width="60%">
</p>

## How it works

```
Browser (index.html + scripts.js)
   │  POST /api/generate  { prompt }
   ▼
Vercel serverless function (api/generate.js)
   │  reads GROQ_API_KEY from the environment
   ▼
Groq API (chat completions, model openai/gpt-oss-120b)
```

- **The key stays on the server.** The front end only calls `/api/generate`. The function reads `GROQ_API_KEY` from Vercel's environment variables, calls Groq and returns just the generated code.
- **Input is validated on the server:** empty prompts and prompts longer than 500 characters are rejected, and Groq errors (rate limits, timeouts) become clear messages for the user.
- **The preview is sandboxed:** the generated code runs in an `<iframe sandbox>` without scripts, so it can only use HTML and CSS.
- **The model is configurable** through the `GROQ_MODEL` environment variable.

## Tech

HTML, CSS and JavaScript on the front end; a Vercel Function (Node.js, Web `Request`/`Response` API) on the back end; Groq's OpenAI-compatible API.

## Running locally

You need Node.js and a free API key from [Groq](https://console.groq.com/keys).

```bash
git clone https://github.com/lucaspalmasanches/aigenerator.git
cd aigenerator
```

Create a `.env` file in the project folder with one line, `GROQ_API_KEY=your_key_here`, then run:

```bash
npx vercel dev
```

`vercel dev` serves the page and runs the function locally at http://localhost:3000. The `.env` file is in `.gitignore` and is never committed. Opening `index.html` directly won't work, because the page needs the function.

## Deploying

1. Import the repository in [Vercel](https://vercel.com/new) (no build settings needed).
2. In the project's environment variables, add `GROQ_API_KEY` with your key.
3. Deploy.

## What I learned

- Why an API key can't be hidden in front-end code, and how a serverless function solves it
- Writing a small back end: validating input, calling a third-party API and mapping its errors
- Asynchronous JavaScript with `fetch` and `async/await`, with loading and error states in the UI
- Rendering untrusted, AI-generated markup safely in a sandboxed iframe
