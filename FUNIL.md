# Funil Atlas Medicine: plataformas de checkout

Plataforma ativa no app: **GG Checkout** (`app_settings.checkout_plataforma = gg`).
Webhook GG: `/api/gg-webhook?token=...` (token em `app_settings.gg_token`). Webhook Zuptos: `/api/zuptos-webhook?token=...` (`app_settings.zuptos_token`).

## GG Checkout

| Etapa | Produto no app | ID no GG | Checkout |
|---|---|---|---|
| Front (só na landing page) | atlas-front (6 volumes) | d923f34c-c7ef-4e2c-95f2-a8cdd720ffa5 | https://ggcheckout.app/checkout/v5/U6TuC0GXvpSSIoSLhxVIWl |
| Orderbump 1 | quiz-240 (Treino, 240 questões) | eadabb2e-32a6-4ba7-ba10-b8fa8c45f91a | https://ggcheckout.app/checkout/v5/m4iftd8hHUo6E5NNXaeBMJ |
| Orderbump 2 | flashcards-160 (160 cartas) | 3c61b414-fe7c-4048-aa4a-86b412661d83 | https://ggcheckout.app/checkout/v5/6zrH6ZXc5AsWR5aSJyGDfK |
| Orderbump 3 | mind-maps (Mapas Mentais) | 624cea94-8fc4-41cf-b5e9-2e98ae063ad6 | https://ggcheckout.app/checkout/v5/t4HFdimLKlV3obzlvFGiZX |
| Upsell 1 | pathology-atlas (Atlas de Patologia) | affb0bac-b5ae-4afc-83a7-9165c0845225 | https://ggcheckout.app/checkout/v5/AGXiI99pm14558Q8qRQ38o |

## Zuptos

| Etapa | Produto no app | Código do checkout (também cadastrado como ID) | Checkout |
|---|---|---|---|
| Front (só na landing page) | atlas-front | b88e823efdb353d1 | https://app.zuptos.com.br/checkout/b88e823efdb353d1 |
| Orderbump 1 | quiz-240 | a333c89d54825efe | https://app.zuptos.com.br/checkout/a333c89d54825efe |
| Orderbump 2 | flashcards-160 | c72f484585e4fb1b | https://app.zuptos.com.br/checkout/c72f484585e4fb1b |
| Orderbump 3 | mind-maps | 91b96c9095a6267b | https://app.zuptos.com.br/checkout/91b96c9095a6267b |
| Upsell 1 | pathology-atlas | 34c55174329438f7 | https://app.zuptos.com.br/checkout/34c55174329438f7 |

IDs de produto da Zuptos (vêm em `products[].id`, o código do checkout vem em `offer_id`), já cadastrados:
- atlas-front: 01a2a5ba-842c-7123-bc95-639e0eaad68b
- quiz-240: 01a2a988-16da-7b0d-acdd-e8c723f407c3
- flashcards-160: 01a2a98b-fe05-7e0c-b21c-8be9577d2979
- mind-maps: 01a2a98e-a9be-72c9-908f-c838116df643
- pathology-atlas: ainda não visto (casa pelo offer_id 34c55174329438f7 ou pelo nome).

## Marcação por cliente

`checkout_tags`: compra aprovada fixa a plataforma da venda; pagamento recusado/expirado inverte (gg <-> zuptos). Os links do app usam `checkout_urls[tag]`, senão `checkout_url` (GG).

## E-mails automáticos (Gmail suporte.atlasmedicine@gmail.com)

- **Acesso** (`api/_lib/email.ts`): sai logo depois da compra aprovada, um por compra. Variáveis na Vercel: `GMAIL_USER`, `GMAIL_APP_PASSWORD` (senha de app do Google).
- **Remarketing** (`api/_lib/remarketing.ts`, textos em `api/_lib/remarketing-copy.ts`): quem comprou o front pela Zuptos recebe 3 e-mails por dia (9h, 14h30 e 20h de Brasília, pelos crons do `vercel.json`) durante 15 dias, sempre de um produto que ainda não tem (Treino Visual, Flashcards, Mapas Mentais, Patologia, em rodízio). Comprou: o produto sai da rotação. Comprou tudo, reembolso, bloqueio ou clicou em "Não quero mais receber ofertas": para. Links com `utm_source=email&utm_medium=remarketing&utm_campaign=atlas-remarketing&utm_content=<produto>-d<dia>-s<horário>`. Teste no painel admin, aba Vendas.
- **Ativação** (`api/_lib/ativacao.ts`): quem comprou o Atlas (Zuptos ou GG) e ainda não criou a senha recebe até 6 lembretes (12 h, 36 h, 3, 5, 8 e 12 dias depois da compra), na rodada de e-mails seguinte. Para quando a conta é criada. Na rodada em que recebe um lembrete, a pessoa não recebe oferta.
- **Pop-up diário no app** (`src/App.tsx`): uma vez por dia (horário de Brasília, por aparelho), 2,5 s depois de entrar, mostra uma oferta com banner. Rodízio: Patologia, Treino Visual, Flashcards, Mapas Mentais; o que já foi comprado sai da fila. Clique conta como `utm_medium=popup-diario`. Os pop-ups por tempo (45 s, a cada 4 min) continuam.
