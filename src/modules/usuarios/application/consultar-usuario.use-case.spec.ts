import { UsuariosEmMemoriaRepositorio } from "../../../../test/helpers/usuarios-em-memoria.repositorio";
import { Usuario } from "../domain/usuario";
import { ConsultarUsuarioUseCase } from "./consultar-usuario.use-case";

describe("ConsultarUsuarioUseCase", () => {
	it("devolve id, nome, email e criadoEm (sem senhaHash)", async () => {
		const repositorio = new UsuariosEmMemoriaRepositorio();
		const usuario = await repositorio.criar(Usuario.novo({ nome: "Maria", email: "maria@exemplo.com", senhaHash: "h" }));

		const resultado = await new ConsultarUsuarioUseCase(repositorio).executar(usuario.id);

		expect(resultado).toEqual({ id: usuario.id, nome: "Maria", email: "maria@exemplo.com", criadoEm: usuario.criadoEm });
	});

	it("usuário inexistente → 404 USUARIO_NAO_ENCONTRADO", async () => {
		await expect(new ConsultarUsuarioUseCase(new UsuariosEmMemoriaRepositorio()).executar("x")).rejects.toMatchObject({
			codigo: "USUARIO_NAO_ENCONTRADO",
			statusCode: 404,
		});
	});
});
