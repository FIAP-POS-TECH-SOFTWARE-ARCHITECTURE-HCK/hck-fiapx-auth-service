import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, UseGuards } from "@nestjs/common";
import { AutenticarUsuarioUseCase, type TokenAcesso } from "../application/autenticar-usuario.use-case";
import { CadastrarUsuarioUseCase, type UsuarioCadastrado } from "../application/cadastrar-usuario.use-case";
import { ConsultarUsuarioUseCase, type PerfilUsuario } from "../application/consultar-usuario.use-case";
import { ExcluirUsuarioUseCase } from "../application/excluir-usuario.use-case";
import { CadastroDto } from "./dto/cadastro.dto";
import { LoginDto } from "./dto/login.dto";
import { JwtGuard, UsuarioAtual, type UsuarioAutenticado } from "./jwt.guard";
import { LimiteLoginGuard } from "./limite-login.guard";

@Controller("auth")
export class AuthController {
	constructor(
		private readonly cadastrarUsuario: CadastrarUsuarioUseCase,
		private readonly autenticarUsuario: AutenticarUsuarioUseCase,
		private readonly consultarUsuario: ConsultarUsuarioUseCase,
		private readonly excluirUsuario: ExcluirUsuarioUseCase,
	) {}

	@Post("cadastro")
	@HttpCode(HttpStatus.CREATED)
	cadastrar(@Body() dto: CadastroDto): Promise<UsuarioCadastrado> {
		return this.cadastrarUsuario.executar(dto);
	}

	@Post("login")
	@HttpCode(HttpStatus.OK)
	@UseGuards(LimiteLoginGuard)
	login(@Body() dto: LoginDto): Promise<TokenAcesso> {
		return this.autenticarUsuario.executar(dto);
	}

	@Get("me")
	@UseGuards(JwtGuard)
	me(@UsuarioAtual() usuario: UsuarioAutenticado): Promise<PerfilUsuario> {
		return this.consultarUsuario.executar(usuario.id);
	}

	@Delete("me")
	@HttpCode(HttpStatus.NO_CONTENT)
	@UseGuards(JwtGuard)
	excluir(@UsuarioAtual() usuario: UsuarioAutenticado): Promise<void> {
		return this.excluirUsuario.executar(usuario.id);
	}
}
