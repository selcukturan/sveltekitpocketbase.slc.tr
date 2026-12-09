import * as v from 'valibot';
import { errorKeys, inputMeta } from './meta';

// PocketBase "Password" alanı (auth koleksiyonları): required, min length (varsayılan 8), max length (bcrypt: 71)
// - karakter kısıtı yok (base.text'in güvenli karakter listesi şifreye uygulanmaz)
// - min: yalnızca değer girildiyse kontrol edilir (boş + isteğe bağlı alan geçerlidir: güncellemede "değiştirme")
// - Form alanının adı _ ile başlamalı (_password): SvelteKit alt çizgili alanları form değerleriyle istemciye geri
//   göndermez (bkz. guarded.remote.ts → giriş formu).
type PasswordOptions = { required?: boolean; min?: number; max?: number; message?: string };

const _Password = ({ required = true, min = 8, max = 71, message = errorKeys.required }: PasswordOptions = {}) =>
	v.pipe(
		v.optional(v.string(), ''),
		v.check((input) => !required || input !== '', message),
		v.check((input) => input === '' || input.length >= min, errorKeys.minLength),
		v.maxLength(max, errorKeys.maxLength),
		inputMeta({ required, min, max })
	);

export function Password<Key extends string>(key: Key, options: PasswordOptions = {}) {
	return {
		[`${key}`]: _Password(options)
	} as { [P in Key]: ReturnType<typeof _Password> };
}
