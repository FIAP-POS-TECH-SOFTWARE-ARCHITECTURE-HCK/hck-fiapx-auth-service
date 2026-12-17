import { createLocalJWKSet, decodeProtectedHeader, jwtVerify } from "jose";
import { ISSUER_TESTE, pemDeTeste } from "../../../../test/helpers/chaves";
import { Usuario } from "../domain/usuario";
import { carregarChaves } from "./chaves";
import { EmissorTokenJose } from "./emissor-token.jose";

describe("EmissorTokenJose", () => {
	const chaves = carregarChaves(pemDeTeste());
	const emissor = new EmissorTokenJose(chaves, { issuer: ISSUER_TESTE });
	const usuario = Usuario.novo({ nome: "Maria Silva", email: "maria@exemplo.com", senhaHash: "h" });

	it("emite RS256 com kid, válido no JWKS do serviço, com as claims do contrato e 1 h de validade", async () => {
		const token = await emissor.emitir(usuario);

		const { payload, protectedHeader } = await jwtVerify(token, createLocalJWKSet({ keys: [chaves.jwkPublico] }), {
			issuer: ISSUER_TESTE,
			audience: "fiapx-api",
		});
		expect(protectedHeader).toEqual({ alg: "RS256", kid: chaves.jwkPublico.kid, typ: "JWT" });
		expect(payload).toMatchObject({ sub: usuario.id, email: "maria@exemplo.com", nome: "Maria Silva" });
		expect(payload.exp! - payload.iat!).toBe(3600);
		expect(emissor.expiraEmSegundos).toBe(3600);
	});

	it("o token não leva o hash da senha", async () => {
		const token = await emissor.emitir(usuario);

		expect(decodeProtectedHeader(token).alg).toBe("RS256");
		expect(Buffer.from(token.split(".")[1], "base64url").toString()).not.toContain("senhaHash");
	});
});
