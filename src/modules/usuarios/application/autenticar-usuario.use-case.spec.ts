import { hashSenhaFalso, UsuariosEmMemoriaRepositorio } from "../../../../test/helpers/usuarios-em-memoria.repositorio";
import { ErroDominio } from "../../../common/errors/erro-dominio";
import { Usuario } from "../domain/usuario";
import { AutenticarUsuarioUseCase } from "./autenticar-usuario.use-case";
import type { EmissorToken } from "./emissor-token";

describe("AutenticarUsuarioUseCase", () => {
	let repositorio: UsuariosEmMemoriaRepositorio;
	let hash: typeof hashSenhaFalso & { verificar: jest.Mock; gerar: jest.Mock };
	let casoDeUso: AutenticarUsuarioUseCase;
	const emissor: EmissorToken = { emitir: async (u) => `token-de-${u.id}`, expiraEmSegundos: 3600 };

	beforeEach(async () => {
		repositorio = new UsuariosEmMemoriaRepositorio();
		hash = { gerar: jest.fn(hashSenhaFalso.gerar), verificar: jest.fn(hashSenhaFalso.verificar) };
		casoDeUso = new AutenticarUsuarioUseCase(repositorio, hash, emissor);
		await repositorio.criar(Usuario.novo({ nome: "Maria", email: "maria@exemplo.com", senhaHash: "hash:segredo123" }));
	});

	it("senha certa com e-mail em outra caixa e com espaços → token Bearer de 3600 s", async () => {
		const usuario = await repositorio.buscarPorEmail("maria@exemplo.com");

		const resultado = await casoDeUso.executar({ email: " Maria@Exemplo.com ", senha: "segredo123" });

		expect(resultado).toEqual({ accessToken: `token-de-${usuario!.id}`, tokenType: "Bearer", expiresIn: 3600 });
	});

	it.each([
		["senha errada", "maria@exemplo.com", "errada123"],
		["e-mail inexistente", "ninguem@exemplo.com", "segredo123"],
		["e-mail mal formado", "maria", "segredo123"],
	])("%s → 401 CREDENCIAIS_INVALIDAS com a mesma mensagem", async (_caso, email, senha) => {
		const promessa = casoDeUso.executar({ email, senha });

		await expect(promessa).rejects.toBeInstanceOf(ErroDominio);
		await expect(promessa).rejects.toMatchObject({
			codigo: "CREDENCIAIS_INVALIDAS",
			statusCode: 401,
			message: "E-mail ou senha inválidos",
		});
	});

	it("e-mail inexistente também calcula um hash (tempo de resposta parecido)", async () => {
		await expect(casoDeUso.executar({ email: "ninguem@exemplo.com", senha: "segredo123" })).rejects.toThrow();

		expect(hash.verificar).toHaveBeenCalledTimes(1);
		expect(hash.verificar.mock.calls[0][1]).toBe("segredo123");
	});
});
