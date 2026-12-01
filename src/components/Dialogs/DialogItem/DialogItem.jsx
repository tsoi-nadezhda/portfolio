import React from 'react'
import s from "../Dialogs.module.css"
import { NavLink } from 'react-router-dom'
import { useLang } from "../../../lang/language"
const DialogItem = (props) => {
    const { t } = useLang()
    return (
        <div className={s.dialog}>
            <NavLink className={({ isActive }) => isActive ? s.active : undefined} to={`/dialogs/${props.id}`}>
                <span>{props.name}</span>
                {props.lastMessage ? <small>{props.lastMessage}</small> : <small>{t("noMessages")}</small>}
            </NavLink>
        </div>
    )
}
export default DialogItem;
