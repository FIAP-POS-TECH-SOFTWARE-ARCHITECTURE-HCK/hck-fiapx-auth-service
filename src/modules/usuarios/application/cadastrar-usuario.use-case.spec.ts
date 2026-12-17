import { hashSenhaFalso, UsuariosEmMemoriaRepositorio } from "../../../../test/helpers/usuarios-em-memoria.repositorio";
import { ErroDominio } from "../../../common/errors/erro-dominio";
import { CadastrarUsuarioUseCase } from "./cadastrar-usuario.use-case";

describe("CadastrarUsuarioUseCase", () => {
	let repositorio: UsuariosEmMemoriaRepositorio;
	let casoDeUso: CadastrarUsuarioUseCase;

	beforeEach(() => {
		repositorio = new UsuariosEmMemoriaRepositorio();
		casoDeUso = new CadastrarUsuarioUseCase(repositorio, hashSenhaFalso);
	});

	it("grava o e-mail normalizado e a senha com hash", async () => {
		const resultado = await casoDeUso.executar({ nome: "Maria", email: " Maria@Exemplo.com ", senha: "segredo123" });

		expect(resultado.email).toBe("maria@exemplo.com");
		const gravado = await repositorio.buscarPorId(resultado.id);
		expect(gravado?.email).toBe("maria@exemplo.com");
		expect(gravado?.senhaHash).toBe("hash:segredo123");
	});

	it("devolve só id, nome e e-mail (nunca a senha nem o hash)", async () => {
		const resultado = await casoDeUso.executar({ nome: "Maria", email: "maria@exemplo.com", senha: "segredo123" });

		expect(Object.keys(resultado).sort()).toEqual(["email", "id", "nome"]);
	});

	it("e-mail já cadastrado (com outra caixa e espaços) → EMAIL_JA_CADASTRADO 409", async () => {
		await casoDeUso.executar({ nome: "Maria", email: "maria@exemplo.com", senha: "segredo123" });

		const promessa = casoDeUso.executar({ nome: "Outra", email: " MARIA@exemplo.com", senha: "segredo456" });

		await expect(promessa).rejects.toBeInstanceOf(ErroDominio);
		await expect(promessa).rejects.toMatchObject({ codigo: "EMAIL_JA_CADASTRADO", statusCode: 409 });
	});

	it("e-mail inválido → EMAIL_INVALIDO sem gravar", async () => {
		await expect(casoDeUso.executar({ nome: "Maria", email: "maria", senha: "segredo123" })).rejects.toMatchObject({
			codigo: "EMAIL_INVALIDO",
		});
		expect(repositorio.usuarios.size).toBe(0);
	});
});
