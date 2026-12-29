# Site Rennó Gonçalves Advocacia

Site estático em `public/`, sem etapa de build. O informativo jurídico e o login dos sócios usam o Supabase.

- `public/index.html`, `estilo.css`, `site.js`: site público
- `public/painel.html`, `painel.css`, `painel.js`: área dos sócios, em `/painel`
- `public/texto.js`: monta os textos do informativo, sempre como texto puro
- `public/config.js`: endereço e chave pública do Supabase
- `public/supabase.js`: supabase-js 2.121.0
- `banco/`: tabelas e regras de acesso
- `wrangler.jsonc` e `public/_headers`: publicação e cabeçalhos de segurança na Cloudflare

## Acesso dos sócios

Só entra no painel quem tem conta no Supabase e está na tabela `public.socios`. Não há cadastro aberto na página.

## Ver no computador

`npx serve public`
