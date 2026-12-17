import type { Usuario } from "../domain/usuario";

export const EMISSOR_TOKEN = Symbol("EmissorToken");

export interface EmissorToken {
	readonly expiraEmSegundos: number;
	emitir(usuario: Usuario): Promise<string>;
}
