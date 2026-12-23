import { ErroDominio } from "../../../common/errors/erro-dominio";

const TAMANHO_MAXIMO = 254;

/**
 * Um único "@", parte local não vazia, nada de espaço e um ponto no domínio com algo antes e depois
 * (o mesmo que /^[^\s@]+@[^\s@]+\.[^\s@]+$/, sem o backtracking da regex).
 */
function formatoValido(valor: string): boolean {
	const arroba = valor.indexOf("@");
	if (arroba <= 0 || valor.includes("@", arroba + 1) || /\s/.test(valor)) return false;
	const dominio = valor.slice(arroba + 1);
	const ponto = dominio.indexOf(".", 1);
	return ponto > 0 && ponto < dominio.length - 1;
}

/** E-mail normalizado (trim + minúsculas): é assim que ele é gravado e buscado. */
export class Email {
	private constructor(readonly valor: string) {}

	static criar(valor: string): Email {
		const normalizado = valor.trim().toLowerCase();
		if (normalizado.length > TAMANHO_MAXIMO || !formatoValido(normalizado)) {
			throw new ErroDominio("EMAIL_INVALIDO", "E-mail inválido", 400);
		}
		return new Email(normalizado);
	}
}
