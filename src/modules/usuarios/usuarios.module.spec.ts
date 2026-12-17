import { Test } from "@nestjs/testing";
import { UsuariosModule } from "./usuarios.module";

describe("UsuariosModule — subida", () => {
	const original = process.env.JWT_PRIVATE_KEY;

	afterEach(() => {
		process.env.JWT_PRIVATE_KEY = original;
	});

	it.each([
		["ausente", undefined],
		["inválida", "lixo"],
	])("não sobe com JWT_PRIVATE_KEY %s", async (_caso, valor) => {
		if (valor === undefined) delete process.env.JWT_PRIVATE_KEY;
		else process.env.JWT_PRIVATE_KEY = valor;

		await expect(Test.createTestingModule({ imports: [UsuariosModule] }).compile()).rejects.toThrow(
			"JWT_PRIVATE_KEY ausente ou inválida",
		);
	});
});
