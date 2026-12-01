import { useForm } from 'react-hook-form';
import { useLang } from "../../lang/language"
import s from "./Login.module.css"

const LoginForm = (props) => {
    const { register, handleSubmit, formState: { errors } } = useForm();
    const { t } = useLang()

    return <div className={s.loginForm}>
        <form onSubmit={handleSubmit(props.onSubmit)}>
            <h1>{props.isSignUp ? t("createAccount") : t("signIn")}</h1>
            {props.isSignUp ? <div className={s.inputField}>
                <label>{t("name")}</label>
                <input type="text" autoComplete="name" {...register('name', { required: t("nameRequired") })} />
                {errors.name ? <span>{errors.name.message}</span> : null}
            </div> : null}
            <div className={s.inputField}>
                <label>{t("email")}</label>
                <input type="email" autoComplete="email" inputMode="email" {...register('email', { required: t("emailRequired") })} />
                {errors.email ? <span>{errors.email.message}</span> : null}
            </div>
            <div className={s.inputField}>
                <label>{t("password")}</label>
                <input type="password" autoComplete={props.isSignUp ? "new-password" : "current-password"} {...register('password', {
                    required: t("passwordRequired"),
                    minLength: props.isSignUp ? { value: 4, message: t("passwordShort") } : undefined
                })} />
                {errors.password ? <span>{errors.password.message}</span> : null}
            </div>
            {props.isSignUp ? null : <div className={`${s.inputField} ${s.remember}`}>
                <div>{t("remember")}</div>
                <input type="checkbox" {...register('rememberMe')} />
            </div>}
            {props.error ? <div className={s.error}>{props.error}</div> : null}
            <button type="submit">{props.isSignUp ? t("signUp") : t("signIn")}</button>
            <button type="button" className={s.switchMode} onClick={props.onSwitch}>
                {props.isSignUp ? t("haveAccount") : t("newHere")}
            </button>
        </form>
    </div>
}
export default LoginForm
