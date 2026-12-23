# hck-fiapx-auth-service

## O que é

Cadastro, login e emissão de JWT (RS256/JWKS) do FIAP X. Na exclusão de conta publica `UsuarioExcluido`
(outbox → SNS `hck-fiapx-eventos-<env>`), e o video-service apaga os vídeos do usuário. Responsabilidade, entradas,
saídas e decisões locais em [docs/arquitetura.md](docs/arquitetura.md).

### Rotas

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

A especificação OpenAPI é gerada do código: Swagger UI em `/api/auth/docs` (local e homolog, com `SWAGGER_HABILITADO=true`)
e o JSON versionado em [`docs/openapi.json`](docs/openapi.json). A collection da API (Bruno e Postman) fica no
[hck-fiapx-video-service](https://github.com/FIAP-POS-TECH-SOFTWARE-ARCHITECTURE-HCK/hck-fiapx-video-service/tree/main/bruno).

## Como rodar localmente

> Primeira vez no projeto? O [guia de execução](https://github.com/FIAP-POS-TECH-SOFTWARE-ARCHITECTURE-HCK/hck-fiapx-infra-db/blob/main/docs/guia-de-execucao.md) mostra o passo a passo do zero: clonar os repositórios, rodar
> tudo localmente e subir numa conta do AWS Academy.

**Só este serviço**, com as dependências do `docker-compose.dev.yml`:

```bash
npm ci
npm run dev:up            # Postgres, Redis, MiniStack e Mailpit
npm run aws:local         # tópicos, filas e bucket no MiniStack
cp .env.example .env      # e cole a chave gerada abaixo em JWT_PRIVATE_KEY
node -e "console.log(require('crypto').generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'}))"
npm run db:migrate
npm run start:dev         # http://localhost:3001/health e http://localhost:3001/api/auth/docs
```

Sem `JWT_PRIVATE_KEY` válida ou sem `SNS_TOPICO_EVENTOS_ARN` o serviço não sobe.

**O sistema inteiro** (os 4 serviços e a web) sobe com o script da web, com os repositórios clonados lado a lado:

```bash
cd ../hck-fiapx-web
npm run e2e:ambiente            # http://localhost:3000
npm run e2e:ambiente -- --parar
```

## Testes e cobertura

- `npm run test:cov`: unitários e BDD (`test/bdd/features`), cobertura mínima de 80% (linhas e branches);
- `npm run test:integracao`: Postgres e MiniStack com Testcontainers (Docker ligado);
- `npm run sonar:scan`: análise no SonarQube e quality gate "Cobertura 80" (o mesmo script do CI; SonarQube em `SONAR_HOST_URL`, padrão `http://localhost:9000`);
- `npm run db:schema`: regenera `db/schema.sql` a partir do `prisma/schema.prisma`.

![Análise no SonarQube](docs/evidencias/sonar.png)

## CI/CD

- **CI** (`.github/workflows/ci.yml`, workflow comum da organização) em todo PR: `lint` (com a conferência de que
  `docs/openapi.json` está atualizado), `testes`, `integracao`, `qualidade` (SonarQube), `contrato`, `build` e `seguranca`
  (`npm audit` e Trivy).
- **CD** (`.github/workflows/cd.yml`, CD reutilizável `cd-servico-k8s.yml`): imagem no ECR
  `hck-fiapx-auth-service:<ambiente>-<sha>`, Secret a partir do SSM (`/fiapx/<ambiente>/...`), Job de migrations,
  `kubectl apply -k k8s/overlays/<ambiente>` e smoke em `/health`. `develop` vai para homolog e `main` para prod.
  Só roda com a variável da organização `AWS_HABILITADO=true`.
- `k8s/base`: Deployment, Service, HPA (2 a 4 réplicas), Ingress em `/api/auth` e ServiceMonitor. O overlay de homolog liga o Swagger.

## Configuração

| Variável                         | Padrão                           | Uso                                                        |
| -------------------------------- | -------------------------------- | ---------------------------------------------------------- |
| `DATABASE_URL`                   | — (obrigatória)                  | PostgreSQL `fiapx_auth_<env>`                              |
| `JWT_PRIVATE_KEY`                | — (obrigatória)                  | chave RSA (PEM PKCS8, ≥ 2048 bits) que assina o JWT        |
| `JWT_ISSUER`                     | `http://localhost:3001/api/auth` | `iss` do token; na nuvem, a URL do gateway com `/api/auth` |
| `SNS_TOPICO_EVENTOS_ARN`         | — (obrigatória)                  | tópico onde o outbox publica `UsuarioExcluido`             |
| `OUTBOX_INTERVALO_MS`            | `2000`                           | intervalo do relay do outbox                               |
| `UV_THREADPOOL_SIZE`             | `4` (Node); `2` no manifesto     | threads do argon2                                          |
| `SWAGGER_HABILITADO`             | `false`                          | serve a Swagger UI em `/api/auth/docs`                     |
| `AWS_REGION`, `AWS_ENDPOINT_URL` | `us-east-1`, —                   | `AWS_ENDPOINT_URL` só no ambiente local (MiniStack)        |
| `PORT`, `LOG_LEVEL`              | `3001`, `info`                   |                                                            |

Os valores locais estão em [`.env.example`](.env.example). Na nuvem, vêm do SSM pelo CD.

## Links

- [Arquitetura deste serviço](docs/arquitetura.md) e [OpenAPI](docs/openapi.json)
- [Visão geral da arquitetura do FIAP X](https://github.com/FIAP-POS-TECH-SOFTWARE-ARCHITECTURE-HCK/hck-fiapx-video-service/blob/main/docs/arquitetura/visao-geral.md)
- Banco: [`prisma/schema.prisma`](prisma/schema.prisma), [`prisma/migrations/`](prisma/migrations/), [`db/schema.sql`](db/schema.sql)
- Organização: [FIAP-POS-TECH-SOFTWARE-ARCHITECTURE-HCK](https://github.com/FIAP-POS-TECH-SOFTWARE-ARCHITECTURE-HCK)
