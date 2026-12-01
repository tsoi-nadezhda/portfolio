import React from 'react'
import { useLang } from "../../lang/language"
import s from "./News.module.css"
const News = () => {
    const { t } = useLang()
    return (
        <div className={s.page}>
            {t("news")}
        </div>
    )
}
export default News;