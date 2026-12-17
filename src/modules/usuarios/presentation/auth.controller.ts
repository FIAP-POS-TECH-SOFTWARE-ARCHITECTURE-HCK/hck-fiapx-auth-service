import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from "@nestjs/common";
import { AutenticarUsuarioUseCase, type TokenAcesso } from "../application/autenticar-usuario.use-case";
import { CadastrarUsuarioUseCase, type UsuarioCadastrado } from "../application/cadastrar-usuario.use-case";
import { CadastroDto } from "./dto/cadastro.dto";
import { LoginDto } from "./dto/login.dto";
import { LimiteLoginGuard } from "./limite-login.guard";

@Controller("auth")
export class AuthController {
	constructor(
		private readonly cadastrarUsuario: CadastrarUsuarioUseCase,
		private readonly autenticarUsuario: AutenticarUsuarioUseCase,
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
}
