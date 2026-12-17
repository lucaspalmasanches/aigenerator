// Função serverless (Vercel): o navegador chama /api/generate e só este código, no servidor, fala com a Groq.
// A chave fica na variável de ambiente GROQ_API_KEY do projeto na Vercel e nunca chega ao navegador.

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b"
const MAX_PROMPT_LENGTH = 500

const SYSTEM_PROMPT =
    "Você é um gerador de código HTML e CSS. Responda somente com código puro. Nunca use crases, markdown ou explicações. " +
    "Formato: primeiro <style> com CSS, depois o HTML. Não use JavaScript. Siga exatamente o que o usuário pedir. " +
    "Se pedir algo quicando, use translateY no @keyframes. Se pedir algo girando, use rotate."

function json(body, status = 200) {
    return Response.json(body, { status })
}

// Mesmo com a instrução, alguns modelos embrulham a resposta em ```html ... ```
function stripCodeFences(text) {
    return text.replace(/^\s*```[a-z]*\s*/i, "").replace(/\s*```\s*$/, "").trim()
}

export default {
    async fetch(request) {
        if (request.method !== "POST") {
            return json({ error: "Use o método POST." }, 405)
        }

        const apiKey = process.env.GROQ_API_KEY
        if (!apiKey) {
            return json({ error: "O servidor não está configurado: falta a variável GROQ_API_KEY." }, 500)
        }

        let prompt
        try {
            ;({ prompt } = await request.json())
        } catch {
            return json({ error: "Corpo da requisição inválido." }, 400)
        }

        if (typeof prompt !== "string" || prompt.trim() === "") {
            return json({ error: "Descreva o que você quer gerar." }, 400)
        }
        if (prompt.length > MAX_PROMPT_LENGTH) {
            return json({ error: `Use no máximo ${MAX_PROMPT_LENGTH} caracteres.` }, 400)
        }

        let groqResponse
        try {
            groqResponse = await fetch(GROQ_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model: MODEL,
                    max_completion_tokens: 4096,
                    messages: [
                        { role: "system", content: SYSTEM_PROMPT },
                        { role: "user", content: prompt.trim() },
                    ],
                }),
                signal: AbortSignal.timeout(30_000),
            })
        } catch {
            return json({ error: "Não foi possível falar com a IA. Tente novamente." }, 502)
        }

        if (groqResponse.status === 429) {
            return json({ error: "Muitos pedidos agora. Tente de novo em alguns segundos." }, 429)
        }
        if (!groqResponse.ok) {
            const detail = await groqResponse.json().catch(() => null)
            console.error("Erro da Groq:", groqResponse.status, detail)
            const groqCode = detail?.error?.code ?? null
            if (groqResponse.status === 401) {
                return json({ error: "A chave da Groq foi recusada. Confira a variável GROQ_API_KEY na Vercel.", groqStatus: 401, groqCode }, 502)
            }
            return json({ error: "A IA não respondeu como esperado. Tente novamente.", groqStatus: groqResponse.status, groqCode }, 502)
        }

        const data = await groqResponse.json()
        const code = stripCodeFences(data.choices?.[0]?.message?.content ?? "")
        if (!code) {
            return json({ error: "A IA devolveu uma resposta vazia. Tente descrever de outro jeito." }, 502)
        }

        return json({ code })
    },
}
