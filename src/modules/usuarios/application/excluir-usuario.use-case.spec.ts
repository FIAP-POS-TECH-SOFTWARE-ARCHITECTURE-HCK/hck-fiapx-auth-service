import { UsuariosEmMemoriaRepositorio } from "../../../../test/helpers/usuarios-em-memoria.repositorio";
import { executarComCorrelacao } from "../../../common/logging/correlacao";
import { Usuario } from "../domain/usuario";
import { ExcluirUsuarioUseCase } from "./excluir-usuario.use-case";

describe("ExcluirUsuarioUseCase", () => {
	it("exclui e grava UsuarioExcluido com o correlacaoId da requisição", async () => {
		const repositorio = new UsuariosEmMemoriaRepositorio();
		const usuario = await repositorio.criar(Usuario.novo({ nome: "Maria", email: "maria@exemplo.com", senhaHash: "h" }));

		await executarComCorrelacao("corr-1", () => new ExcluirUsuarioUseCase(repositorio).executar(usuario.id));

		expect(repositorio.outbox).toEqual([
			expect.objectContaining({ tipo: "UsuarioExcluido", correlacaoId: "corr-1", payload: { usuarioId: usuario.id } }),
		]);
	});

	it("fora de requisição usa o próprio eventoId como correlacaoId", async () => {
		const repositorio = new UsuariosEmMemoriaRepositorio();
		const usuario = await repositorio.criar(Usuario.novo({ nome: "Maria", email: "maria@exemplo.com", senhaHash: "h" }));

		await new ExcluirUsuarioUseCase(repositorio).executar(usuario.id);

		expect(repositorio.outbox[0].correlacaoId).toBe(repositorio.outbox[0].eventoId);
	});
});
