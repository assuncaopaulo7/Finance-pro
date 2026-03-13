---
description: Como fazer o deploy do Dashboard Finance Pro
---

1.  **Preparação do Código:**
    *   Certifique-se de que o `server.js` usa `process.env.PORT || 5000`.
    *   Crie um repositório no GitHub e suba todos os arquivos (exceto `node_modules`).

2.  **Deploy no Render:**
    *   Vá para [Render.com](https://render.com) e crie um novo **Web Service**.
    *   Conecte seu repositório GitHub.
    *   Use o comando de build: `npm install`.
    *   Use o comando de start: `node server.js`.

3.  **Persistência de Dados (Opcional mas Recomendado):**
    *   Para manter os dados do SQLite, adicione um **Disk** nas configurações do Render e aponte para o diretório do banco de dados.
    *   *Alternativa:* Use o serviço de PostgreSQL gratuito do Render para maior confiabilidade.
