import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, UseGuards } from "@nestjs/common";
import {
	ApiBadRequestResponse,
	ApiBearerAuth,
	ApiConflictResponse,
	ApiCreatedResponse,
	ApiNoContentResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
	ApiTooManyRequestsResponse,
	ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { ErroResposta } from "../../../common/openapi/openapi";
import { AutenticarUsuarioUseCase, type TokenAcesso } from "../application/autenticar-usuario.use-case";
import { CadastrarUsuarioUseCase, type UsuarioCadastrado } from "../application/cadastrar-usuario.use-case";
import { ConsultarUsuarioUseCase, type PerfilUsuario } from "../application/consultar-usuario.use-case";
import { ExcluirUsuarioUseCase } from "../application/excluir-usuario.use-case";
import { CadastroDto } from "./dto/cadastro.dto";
import { LoginDto } from "./dto/login.dto";
import { PerfilUsuarioResposta, TokenAcessoResposta, UsuarioCadastradoResposta } from "./dto/respostas.dto";
import { JwtGuard, UsuarioAtual, type UsuarioAutenticado } from "./jwt.guard";
import { LimiteLoginGuard } from "./limite-login.guard";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
	constructor(
		private readonly cadastrarUsuario: CadastrarUsuarioUseCase,
		private readonly autenticarUsuario: AutenticarUsuarioUseCase,
		private readonly consultarUsuario: ConsultarUsuarioUseCase,
		private readonly excluirUsuario: ExcluirUsuarioUseCase,
	) {}

	@Post("cadastro")
	@ApiOperation({ summary: "Cria a conta" })
	@ApiCreatedResponse({ type: UsuarioCadastradoResposta })
	@ApiBadRequestResponse({ description: "DADOS_INVALIDOS ou EMAIL_INVALIDO", type: ErroResposta })
	@ApiConflictResponse({ description: "EMAIL_JA_CADASTRADO", type: ErroResposta })
	@HttpCode(HttpStatus.CREATED)
	cadastrar(@Body() dto: CadastroDto): Promise<UsuarioCadastrado> {
		return this.cadastrarUsuario.executar(dto);
	}

	@Post("login")
	@ApiOperation({ summary: "Devolve o JWT (1 h); 5 tentativas por minuto por IP + e-mail" })
	@ApiOkResponse({ type: TokenAcessoResposta })
	@ApiUnauthorizedResponse({
		description: "CREDENCIAIS_INVALIDAS (mesma resposta para e-mail inexistente e senha errada)",
		type: ErroResposta,
	})
	@ApiTooManyRequestsResponse({ description: "MUITAS_TENTATIVAS", type: ErroResposta })
	@HttpCode(HttpStatus.OK)
	@UseGuards(LimiteLoginGuard)
	login(@Body() dto: LoginDto): Promise<TokenAcesso> {
		return this.autenticarUsuario.executar(dto);
	}

	@Get("me")
	@ApiOperation({ summary: "Dados da conta do token" })
	@ApiBearerAuth()
	@ApiOkResponse({ type: PerfilUsuarioResposta })
	@ApiUnauthorizedResponse({ description: "Token ausente, inválido ou expirado", type: ErroResposta })
	@ApiNotFoundResponse({ description: "USUARIO_NAO_ENCONTRADO", type: ErroResposta })
	@UseGuards(JwtGuard)
	me(@UsuarioAtual() usuario: UsuarioAutenticado): Promise<PerfilUsuario> {
		return this.consultarUsuario.executar(usuario.id);
	}

	@Delete("me")
	@ApiOperation({ summary: "Exclui a conta; os vídeos, originais e zips são apagados em seguida (UsuarioExcluido)" })
	@ApiBearerAuth()
	@ApiNoContentResponse({ description: "Conta excluída" })
	@ApiUnauthorizedResponse({ description: "Token ausente, inválido ou expirado", type: ErroResposta })
	@HttpCode(HttpStatus.NO_CONTENT)
	@UseGuards(JwtGuard)
	excluir(@UsuarioAtual() usuario: UsuarioAutenticado): Promise<void> {
		return this.excluirUsuario.executar(usuario.id);
	}
}
