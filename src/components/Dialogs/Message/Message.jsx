import React from 'react'
import { useLang } from "../../../lang/language"
import s from "../Dialogs.module.css"
const Message = (props) => {
    const { t } = useLang()
    return (
        <div className={`${s.message} ${props.me ? s.mine : s.theirs}`}>
            <div>{props.message}</div>
            {props.me ? <div className={s.meta}>
                <span>{props.viewed ? t("seen") : t("sent")}</span>
                <button type="button" className={s.delete} onClick={() => props.onDelete(props.id)}>{t("delete")}</button>
            </div> : null}
        </div>
    )
}
export default Message;
