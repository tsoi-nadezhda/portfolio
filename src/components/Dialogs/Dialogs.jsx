import React, { useEffect, useRef } from 'react'
import s from "./Dialogs.module.css"
import DialogItem from "./DialogItem/DialogItem"
import Message from "./Message/Message"
import { NavLink, useParams } from 'react-router-dom';
import { chatTheme, useLang } from "../../lang/language"

const Dialogs = (props) => {
    const params = useParams()
    const { t } = useLang()
    const theme = chatTheme()
    const themeClass = theme === "paper" ? "" : s[theme]
    const userId = Number(params.userId)
    const messagesArea = useRef(null)
    useEffect(() => {
        props.getDialogs()
    }, [])
    useEffect(() => {
        if (!userId) return
        props.getMessages(userId)
        const timer = setInterval(() => props.refreshMessages(userId), 3000)
        return () => clearInterval(timer)
    }, [userId])
    const lastMessageId = props.state.messagesData.length
        ? props.state.messagesData[props.state.messagesData.length - 1].id
        : null
    useEffect(() => {
        if (messagesArea.current) {
            messagesArea.current.scrollTop = messagesArea.current.scrollHeight
        }
    }, [lastMessageId])
    const sendMessage = () => {
        if (userId) props.sendMessage(userId)
    }
    const updateTextMessage = (e) => {
        props.updateTextMessage(e.target.value)
    }
    const chatUser = props.state.chatUser
    return (
        <div>
            <div className={[s.dialogs, userId ? s.chatOpen : "", themeClass].filter(Boolean).join(" ")}>
                <div className={s.dialogs_items}>
                    {props.state.dialogsData.length
                        ? props.state.dialogsData.map(d => <DialogItem key={d.id} id={d.id} name={d.name} lastMessage={d.lastMessage}></DialogItem>)
                        : <div className={s.empty}>{t("noDialogs")}</div>}
                </div>
                <div className={s.messages}>
                    {userId ? <div className={s.chatHeader}>
                        <NavLink className={s.back} end to="/dialogs">{t("dialogs")}</NavLink>
                        {chatUser ? <div className={s.chatName}>{chatUser.name}</div> : null}
                    </div> : null}
                    <div className={s.messagesArea} ref={messagesArea}>
                        {userId
                            ? props.state.messagesData.length
                                ? props.state.messagesData.map(m => <Message key={m.id} id={m.id} message={m.message} me={m.me} viewed={m.viewed} onDelete={(messageId) => props.deleteMessage(userId, messageId)}></Message>)
                                : <div className={s.empty}>{t("noMessages")}</div>
                            : <div className={s.empty}>{t("choosePerson")}</div>}
                    </div>
                    <div className={s.textArea}>
                        <input type="text" value={props.state.newMessage} onChange={updateTextMessage} placeholder={t("writeMessage")}></input>
                        <button onClick={sendMessage} disabled={!userId || !props.state.newMessage.trim()}>{t("send")}</button>
                    </div>
                </div>
            </div>
        </div>
    )
}
export default Dialogs;
