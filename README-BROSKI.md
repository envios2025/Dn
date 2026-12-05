# Clube Laços Solidários — Integração Broski (MB WAY e Multibanco)

Este projeto integra a API oficial da **Broski** (`https://api.broski.pt`) seguindo a especificação OpenAPI 3.1 em `https://docs.broski.pt/`.

> **Importante (Segurança):** A API da Broski é exclusivamente servidor→servidor (CORS bloqueia chamadas diretas do browser) e a chave `sk_live_...` **nunca** é exposta no HTML/JS público. Ela fica protegida no servidor em `server/.env` (ou variável de ambiente `BROSKI_API_KEY`).

---

## 1. Testar localmente no seu PC (Node.js)
1. Extraia o `index.zip` para uma pasta.
2. Abra o terminal nessa pasta e execute:
   ```bash
   node server.js
   ```
3. Aceda no navegador a: **http://localhost:3000**

---

## 2. Publicar na Vercel
1. Carregue a pasta extraída na Vercel (ou faça `vercel --prod`).
2. Nas definições do projeto na Vercel (**Settings → Environment Variables**), adicione:
   - `BROSKI_API_KEY` = `sk_live_...`
   - `BROSKI_WEBHOOK_SECRET` = *(segredo gerado no painel Broski ao configurar o webhook)*
3. Os endpoints `/api/checkout`, `/api/order-status` e `/api/webhook` ficam automaticamente ativos.

---

## 3. Publicar em hospedagem PHP (cPanel / Hostinger / Apache)
1. Carregue todos os ficheiros extraídos do `index.zip` para `public_html/` (incluindo `.htaccess`, `api/*.php` e `server/.env`).
2. O ficheiro `.htaccess` já bloqueia o acesso público a `server/.env` e encaminha `/api/checkout`, `/api/order-status` e `/api/webhook` para os ficheiros PHP correspondentes.

---

## 4. Configurar Webhook no painel Broski
No painel Broski, adicione o endpoint de webhook com o URL final exato (sem redirecionamentos):
- `https://SEU-DOMINIO/api/webhook`

Guarde o segredo do webhook em `BROSKI_WEBHOOK_SECRET` no ficheiro `server/.env` (ou nas variáveis de ambiente da Vercel) para validar a assinatura `Broski-Signature` (HMAC-SHA256).
