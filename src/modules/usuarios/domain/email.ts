import { ErroDominio } from "../../../common/errors/erro-dominio";

const FORMATO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TAMANHO_MAXIMO = 254;

/** E-mail normalizado (trim + minúsculas): é assim que ele é gravado e buscado. */
export class Email {
	private constructor(readonly valor: string) {}

	static criar(valor: string): Email {
		const normalizado = valor.trim().toLowerCase();
		if (normalizado.length > TAMANHO_MAXIMO || !FORMATO.test(normalizado)) {
			throw new ErroDominio("EMAIL_INVALIDO", "E-mail inválido", 400);
		}
		return new Email(normalizado);
	}
}
