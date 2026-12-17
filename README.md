# hck-fiapx-auth-service

Cadastro, login e emissão de JWT (RS256/JWKS) do FIAP X. Na exclusão de conta publica `UsuarioExcluido`
(outbox → SNS `hck-fiapx-eventos-<env>`), e o video-service apaga os vídeos do usuário.

## Rotas

Prefixo global `/api` (nada reescreve o caminho no ingress nem no gateway).

| Método | Rota                                         | Acesso                         | Resposta                                                                                          |
| ------ | -------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------- |
| POST   | `/api/auth/cadastro`                         | pública                        | 201 `{ id, nome, email }`; 409 `EMAIL_JA_CADASTRADO`                                              |
| POST   | `/api/auth/login`                            | pública, 5/min por IP + e-mail | 200 `{ accessToken, tokenType, expiresIn }`; 401 `CREDENCIAIS_INVALIDAS`; 429 `MUITAS_TENTATIVAS` |
| GET    | `/api/auth/me`                               | Bearer                         | `{ id, nome, email, criadoEm }`; 404 `USUARIO_NAO_ENCONTRADO`                                     |
| DELETE | `/api/auth/me`                               | Bearer                         | 204                                                                                               |
| GET    | `/api/auth/.well-known/jwks.json`            | pública                        | JWKS (só a chave pública)                                                                         |
| GET    | `/api/auth/.well-known/openid-configuration` | pública                        | `{ issuer, jwks_uri }`                                                                            |
| GET    | `/health`, `/metrics`                        | interna                        |                                                                                                   |

Erros no formato `{ statusCode, codigo, mensagem, correlacaoId }`. Senha com argon2id; e-mail gravado em minúsculas e sem espaços.

## Rodar local

```bash
npm ci
npm run dev:up            # Postgres, Redis, MiniStack e Mailpit
npm run aws:local         # tópicos, filas e bucket no MiniStack
cp .env.example .env      # e cole a chave gerada abaixo em JWT_PRIVATE_KEY
node -e "console.log(require('crypto').generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'}))"
npm run db:migrate
npm run start:dev
```

Sem `JWT_PRIVATE_KEY` válida ou sem `SNS_TOPICO_EVENTOS_ARN` o serviço não sobe.

## Testes

- `npm run test:cov`: unitários e BDD (`test/bdd/features`), cobertura mínima de 80%;
- `npm run test:integracao`: Postgres e MiniStack com Testcontainers (Docker ligado);
- `npm run db:schema`: regenera `db/schema.sql` a partir do `prisma/schema.prisma`.

## Deploy

`.github/workflows/cd.yml` chama o CD reutilizável da organização (`cd-servico-k8s.yml`): imagem no ECR
`hck-fiapx-auth-service:<ambiente>-<sha>`, Secret a partir do SSM (`/fiapx/<ambiente>/...`), Job de migrations,
`kubectl apply -k k8s/overlays/<ambiente>` e smoke em `/health`. `develop` vai para homolog e `main` para prod.
Só roda com a variável da organização `AWS_HABILITADO=true`.
