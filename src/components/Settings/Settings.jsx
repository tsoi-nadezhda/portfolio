import React, { useEffect, useState } from "react"
import { useDispatch } from "react-redux"
import { authAPI } from "../../api/api"
import { chatTheme, useLang } from "../../lang/language"
import { clearLocalSession, logOut } from "../../redux/auth_reducer"
import s from "./Settings.module.css"

const themes = [
    { id: "paper", key: "themePaper" },
    { id: "night", key: "themeNight" },
    { id: "sea", key: "themeSea" },
]

const messageOf = (response) => (response.data.messages && response.data.messages[0]) || "Something went wrong"

const Settings = () => {
    const { language, setLanguage, t } = useLang()
    const dispatch = useDispatch()
    const [sessions, setSessions] = useState([])
    const [sessionsError, setSessionsError] = useState("")
    const [currentPassword, setCurrentPassword] = useState("")
    const [newPassword, setNewPassword] = useState("")
    const [repeatPassword, setRepeatPassword] = useState("")
    const [passwordMessage, setPasswordMessage] = useState("")
    const [passwordError, setPasswordError] = useState("")
    const [theme, setTheme] = useState(chatTheme)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [deletePassword, setDeletePassword] = useState("")
    const [deleteError, setDeleteError] = useState("")

    const loadSessions = () => {
        authAPI.sessions().then((response) => {
            if (response.data.resultCode === 0) {
                setSessions(response.data.data.sessions || [])
                setSessionsError("")
                return
            }
            setSessionsError(messageOf(response))
        }).catch(() => setSessionsError("Cannot reach the server"))
    }

    useEffect(() => {
        loadSessions()
    }, [])

    const changePassword = (event) => {
        event.preventDefault()
        setPasswordMessage("")
        setPasswordError("")
        if (newPassword !== repeatPassword) {
            setPasswordError(t("passwordsDiffer"))
            return
        }
        authAPI.changePassword(currentPassword, newPassword).then((response) => {
            if (response.data.resultCode === 0) {
                setCurrentPassword("")
                setNewPassword("")
                setRepeatPassword("")
                setPasswordMessage(t("passwordChanged"))
                return
            }
            setPasswordError(messageOf(response))
        }).catch(() => setPasswordError("Cannot reach the server"))
    }

    const signOutSession = (session) => {
        if (session.current) {
            dispatch(logOut())
            return
        }
        authAPI.signOutSession(session.id).then((response) => {
            if (response.data.resultCode === 0) loadSessions()
            else setSessionsError(messageOf(response))
        }).catch(() => setSessionsError("Cannot reach the server"))
    }

    const chooseTheme = (id) => {
        localStorage.setItem("chatTheme", id)
        setTheme(id)
    }

    const removeAccount = (event) => {
        event.preventDefault()
        setDeleteError("")
        authAPI.deleteAccount(deletePassword).then((response) => {
            if (response.data.resultCode === 0) {
                dispatch(clearLocalSession())
                return
            }
            setDeleteError(messageOf(response))
        }).catch(() => setDeleteError("Cannot reach the server"))
    }

    const place = (session) => [session.browser, session.os].filter(Boolean).join(" · ") || t("signedInEarlier")

    return <div className={s.page}>
        <h1>{t("settings")}</h1>

        <section className={s.section}>
            <h2>{t("language")}</h2>
            <p className={s.note}>{t("languageNote")}</p>
            <div className={s.choices}>
                <button type="button" className={language === "en" ? s.choiceActive : s.choice} onClick={() => setLanguage("en")}>{t("english")}</button>
                <button type="button" className={language === "ru" ? s.choiceActive : s.choice} onClick={() => setLanguage("ru")}>{t("russian")}</button>
            </div>
        </section>

        <section className={s.section}>
            <h2>{t("passwordTitle")}</h2>
            <p className={s.note}>{t("passwordNote")}</p>
            <form className={s.form} onSubmit={changePassword}>
                <label>{t("currentPassword")}<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
                <label>{t("newPassword")}<input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
                <label>{t("repeatPassword")}<input type="password" autoComplete="new-password" value={repeatPassword} onChange={(event) => setRepeatPassword(event.target.value)} /></label>
                {passwordError ? <p className={s.error}>{passwordError}</p> : null}
                {passwordMessage ? <p className={s.ok}>{passwordMessage}</p> : null}
                <button type="submit">{t("changePassword")}</button>
            </form>
        </section>

        <section className={s.section}>
            <h2>{t("sessionsTitle")}</h2>
            <p className={s.note}>{t("sessionsNote")}</p>
            {sessionsError ? <p className={s.error}>{sessionsError}</p> : null}
            {sessions.length ? <ul className={s.sessions}>
                {sessions.map((session) => <li key={session.id}>
                    <div>
                        <strong>{place(session)}</strong>
                        <span>{session.current ? t("thisDevice") : session.place} · {new Date(session.createdAt).toLocaleString(language)}</span>
                    </div>
                    <button type="button" className={s.quiet} onClick={() => signOutSession(session)}>{t("signOut")}</button>
                </li>)}
            </ul> : <p className={s.note}>{t("noSessions")}</p>}
            <button type="button" onClick={() => dispatch(logOut())}>{t("signOut")}</button>
        </section>

        <section className={s.section}>
            <h2>{t("chatTheme")}</h2>
            <p className={s.note}>{t("chatThemeNote")}</p>
            <div className={s.choices}>
                {themes.map((item) => <button
                    key={item.id}
                    type="button"
                    className={theme === item.id ? `${s.theme} ${s[item.id]} ${s.choiceActive}` : `${s.theme} ${s[item.id]}`}
                    onClick={() => chooseTheme(item.id)}
                >{t(item.key)}</button>)}
            </div>
        </section>

        <section className={`${s.section} ${s.danger}`}>
            <h2>{t("deleteTitle")}</h2>
            <p className={s.note}>{t("deleteNote")}</p>
            {deleteOpen ? <form className={s.form} onSubmit={removeAccount}>
                <label>{t("password")}<input type="password" autoComplete="current-password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} /></label>
                {deleteError ? <p className={s.error}>{deleteError}</p> : null}
                <div className={s.choices}>
                    <button type="submit" className={s.dangerButton}>{t("deleteConfirm")}</button>
                    <button type="button" className={s.quiet} onClick={() => setDeleteOpen(false)}>{t("cancel")}</button>
                </div>
            </form> : <button type="button" className={s.dangerButton} onClick={() => setDeleteOpen(true)}>{t("deleteAccount")}</button>}
        </section>
    </div>
}

export default Settings
