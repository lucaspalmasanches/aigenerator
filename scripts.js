const botao = document.querySelector(".botao-gerar")
const caixaTexto = document.querySelector(".caixa-texto")
const blocoCodigo = document.querySelector(".bloco-codigo")
const resultadoCodigo = document.querySelector(".resultado-codigo")
const mensagem = document.querySelector(".mensagem")

// O navegador não fala direto com a Groq: ele chama a função /api/generate (Vercel),
// que guarda a chave da API no servidor e devolve só o código gerado.
async function gerarCodigo() {
    const textoUsuario = caixaTexto.value.trim()
    if (!textoUsuario) {
        mostrarMensagem("Descreva o que você quer gerar.")
        return
    }

    botao.disabled = true
    botao.textContent = "Gerando..."
    mostrarMensagem("")

    try {
        const resposta = await fetch("/api/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: textoUsuario }),
        })
        const dados = await resposta.json().catch(() => ({}))

        if (!resposta.ok) {
            throw new Error(dados.error || "Algo deu errado. Tente novamente.")
        }

        blocoCodigo.textContent = dados.code
        resultadoCodigo.srcdoc = dados.code
    } catch (erro) {
        const semConexao = erro instanceof TypeError
        mostrarMensagem(semConexao ? "Falha de conexão. Verifique sua internet e tente novamente." : erro.message)
    } finally {
        botao.disabled = false
        botao.textContent = "Gerar Código"
    }
}

function mostrarMensagem(texto) {
    mensagem.textContent = texto
}

botao.addEventListener("click", gerarCodigo)
