import { ErroDominio } from "../../../common/errors/erro-dominio";
import { Email } from "./email";

describe("Email", () => {
	it("normaliza com trim e minúsculas", () => {
		expect(Email.criar("  Maria@Exemplo.COM ").valor).toBe("maria@exemplo.com");
	});

	it.each(["", "   ", "maria", "maria@", "@exemplo.com", "maria@exemplo", "ma ria@exemplo.com", `${"a".repeat(250)}@ex.com`])(
		"rejeita %p com EMAIL_INVALIDO",
		(valor) => {
			const erro = capturar(() => Email.criar(valor));
			expect(erro).toBeInstanceOf(ErroDominio);
			expect(erro).toMatchObject({ codigo: "EMAIL_INVALIDO", statusCode: 400 });
		},
	);
});

function capturar(fn: () => unknown): unknown {
	try {
		fn();
	} catch (erro) {
		return erro;
	}
	throw new Error("não lançou");
}
