# Arquitetura do hck-fiapx-auth-service

Parte do FIAP X. A visão do sistema inteiro (containers, fluxos, ADRs) está na [visão geral da arquitetura](https://github.com/FIAP-POS-TECH-SOFTWARE-ARCHITECTURE-HCK/hck-fiapx-video-service/blob/main/docs/arquitetura/visao-geral.md).

## Responsabilidade

Contas de usuário e emissão do token: cadastro, login, consulta e exclusão da conta, e publicação da chave pública (JWKS) que o gateway e o video-service usam para validar o JWT.

## Entradas

| Origem | O quê |
| --- | --- |
| HTTP (gateway e BFF da web) | `POST /api/auth/cadastro`, `POST /api/auth/login`, `GET` e `DELETE /api/auth/me` |
| HTTP (gateway, video-service) | `GET /api/auth/.well-known/jwks.json` e `openid-configuration` |
| SSM (pelo CD) | `DATABASE_URL`, `JWT_PRIVATE_KEY`, `JWT_ISSUER`, `SNS_TOPICO_EVENTOS_ARN` |

## Saídas

| Destino | O quê |
| --- | --- |
| PostgreSQL `fiapx_auth_<env>` | usuários e outbox de eventos ([`db/schema.sql`](../db/schema.sql)) |
| SNS `hck-fiapx-eventos-<env>` | `UsuarioExcluido`, pelo outbox; o video-service apaga os vídeos do usuário |
| Cliente | JWT RS256 de 1 h (`iss`, `aud=fiapx-api`, `sub`, `email`, `nome`) |

## Decisões locais

- **argon2id** com os parâmetros padrão da biblioteca; `UV_THREADPOOL_SIZE=2` no manifesto, porque cada hash usa 64 MiB e o pod tem limite de 256 Mi.
- **Limite de login** de 5 tentativas por minuto por IP + e-mail (`@nestjs/throttler`); a 6ª responde 429 `MUITAS_TENTATIVAS` mesmo com a senha certa. O IP vem do `X-Forwarded-For`, que o ingress-nginx preenche.
- **Mesma resposta** (401 `CREDENCIAIS_INVALIDAS`) para e-mail inexistente e senha errada, para não revelar quais e-mails existem.
- E-mail gravado em minúsculas e sem espaços.
- O `kid` do JWT é derivado do JWK público (SHA-256, 16 primeiros caracteres), então muda sozinho se a chave mudar.
- A exclusão de conta apaga o usuário e grava `UsuarioExcluido` no outbox na mesma transação.

ADRs relacionadas: [0009 JWT RS256 com JWKS](https://github.com/FIAP-POS-TECH-SOFTWARE-ARCHITECTURE-HCK/hck-fiapx-video-service/blob/main/docs/arquitetura/adr/0009-jwt-rs256-com-jwks.md), [0006 SNS e SQS com DLQ (outbox)](https://github.com/FIAP-POS-TECH-SOFTWARE-ARCHITECTURE-HCK/hck-fiapx-video-service/blob/main/docs/arquitetura/adr/0006-sns-e-sqs-com-dlq.md), [0013 LGPD](https://github.com/FIAP-POS-TECH-SOFTWARE-ARCHITECTURE-HCK/hck-fiapx-video-service/blob/main/docs/arquitetura/adr/0013-lgpd-e-retencao.md).
