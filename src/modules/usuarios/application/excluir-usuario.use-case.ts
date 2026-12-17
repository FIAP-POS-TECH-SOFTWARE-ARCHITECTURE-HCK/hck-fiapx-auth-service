import { Inject, Injectable } from "@nestjs/common";
import { obterCorrelacaoId } from "../../../common/logging/correlacao";
import { criarEnvelope } from "../../mensageria/envelope";
import { USUARIOS_REPOSITORIO, type UsuariosRepositorio } from "./usuarios.repositorio";

/** Exclui a conta e registra `UsuarioExcluido` no outbox na mesma transação (o video-service apaga vídeos e zips). */
@Injectable()
export class ExcluirUsuarioUseCase {
	constructor(@Inject(USUARIOS_REPOSITORIO) private readonly usuarios: UsuariosRepositorio) {}

	async executar(id: string): Promise<void> {
		const evento = criarEnvelope("UsuarioExcluido", { usuarioId: id }, "auth", obterCorrelacaoId());
		evento.correlacaoId ||= evento.eventoId;
		await this.usuarios.excluir(id, evento);
	}
}
