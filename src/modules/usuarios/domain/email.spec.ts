import { ErroDominio } from "../../../common/errors/erro-dominio";
import { Email } from "./email";

describe("Email", () => {
	it("normaliza com trim e minúsculas", () => {
		expect(Email.criar("  Maria@Exemplo.COM ").valor).toBe("maria@exemplo.com");
	});

	it.each(["maria@exemplo.com", "a@b.c", "maria.silva+fiapx@sub.exemplo.com.br", "a@b..c", "a@b.c."])("aceita %p", (valor) => {
		expect(Email.criar(valor).valor).toBe(valor);
	});

	it.each([
		"",
		"   ",
		"maria",
		"maria@",
		"@exemplo.com",
		"maria@exemplo",
		"ma ria@exemplo.com",
		`${"a".repeat(250)}@ex.com`,
		"maria@@exemplo.com",
		"maria@exem@plo.com",
		"maria@.com",
		"maria@exemplo.",
		"maria@exem plo.com",
		"maria@exemplo.co\tm",
	])("rejeita %p com EMAIL_INVALIDO", (valor) => {
		const erro = capturar(() => Email.criar(valor));
		expect(erro).toBeInstanceOf(ErroDominio);
		expect(erro).toMatchObject({ codigo: "EMAIL_INVALIDO", statusCode: 400 });
	});
});

function capturar(fn: () => unknown): unknown {
	try {
		fn();
	} catch (erro) {
		return erro;
	}
	throw new Error("não lançou");
}
