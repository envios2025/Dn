# Clube Laços Solidários — Integração Broski (MB WAY e Multibanco)

Este projeto integra a API oficial da **Broski** (`https://api.broski.pt`) seguindo a especificação OpenAPI 3.1 em `https://docs.broski.pt/`.

> **Importante (Segurança):** A API da Broski é exclusivamente servidor→servidor (CORS bloqueia chamadas diretas do browser) e a chave `sk_live_...` **nunca** deve ser exposta no HTML/JS público nem enviada para o GitHub. Configure-a apenas no servidor via variável de ambiente `BROSKI_API_KEY` (ou localmente em `server/.env`, que está listado no `.gitignore`).

---

## 1. Testar localmente no seu PC (Node.js)
1. Extraia o ZIP para uma pasta.
2. Copie `server/.env.example` para `server/.env` e preencha a sua `BROSKI_API_KEY` (e opcionalmente `BROSKI_WEBHOOK_SECRET`).
3. Abra o terminal nessa pasta e execute:
   ```bash
   node server.js
   ```
4. Aceda no navegador a: **http://localhost:3000**

---

## 2. Publicar no GitHub + Vercel
1. Envie o projeto para o GitHub (o ficheiro `.gitignore` impede que `server/.env` seja commitado).
2. Importe o repositório na Vercel.
3. Nas definições do projeto na Vercel (**Settings → Environment Variables**), adicione:
   - `BROSKI_API_KEY` = `sk_live_...`
   - `BROSKI_WEBHOOK_SECRET` = `whbroski_...` *(segredo gerado no painel Broski ao configurar o webhook)*
   - `BROSKI_CHECKOUT_FALLBACK_URL` = `https://SEU-DOMINIO/` *(opcional)*
4. Os endpoints `/api/checkout`, `/api/order-status` e `/api/webhook` ficam automaticamente ativos.

---

## 3. Publicar em hospedagem PHP (cPanel / Hostinger / Apache)
1. Carregue todos os ficheiros extraídos para `public_html/`.
2. Crie `server/.env` diretamente no servidor (fora do Git) a partir de `server/.env.example` com a sua `BROSKI_API_KEY`.
3. O ficheiro `.htaccess` já bloqueia o acesso público a `server/.env` e encaminha `/api/checkout`, `/api/order-status` e `/api/webhook` para os ficheiros PHP correspondentes.

---

## 4. Configurar Webhook no painel Broski
No painel Broski (**Configurações → Webhooks**), adicione o endpoint de webhook com o URL final exato (HTTPS, sem redirecionamentos):
- `https://SEU-DOMINIO/api/webhook`

Guarde o segredo `whbroski_...` em `BROSKI_WEBHOOK_SECRET` no servidor para validar a assinatura `Broski-Signature` (HMAC-SHA256 sobre o corpo cru).
