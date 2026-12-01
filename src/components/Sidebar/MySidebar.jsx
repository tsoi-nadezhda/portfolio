import React from 'react'
import s from "./MySidebar.module.css"
import { NavLink } from 'react-router-dom'
import { useLang } from "../../lang/language"

const fallbackPhoto = "./smile.jpg"

const Person = ({ user, setCurrentUserId, statusEmpty }) => (
    <NavLink className={s.friend} to={`/users/${user.id}`} onClick={() => setCurrentUserId(user.id)}>
        <img src={user.photos.small || fallbackPhoto} alt="" />
        <span>
            <strong>{user.name}</strong>
            <small>{user.status || statusEmpty}</small>
        </span>
    </NavLink>
)

const List = ({ title, text, users, setCurrentUserId, emptyText, statusEmpty }) => (
    <section className={s.section}>
        <h2>{title}</h2>
        <p>{text}</p>
        {users.length
            ? users.map(user => <Person key={user.id} user={user} setCurrentUserId={setCurrentUserId} statusEmpty={statusEmpty} />)
            : <div className={s.empty}>{emptyText}</div>}
    </section>
)

const MySidebar = (props) => {
    const { t } = useLang()
    return (
        <div className={s.page}>
            <List title={t("friends")} text={t("friendsText")} users={props.friends} setCurrentUserId={props.setCurrentUserId} emptyText={t("nobody")} statusEmpty={t("noStatus")} />
            <List title={t("following")} text={t("followingText")} users={props.following} setCurrentUserId={props.setCurrentUserId} emptyText={t("nobody")} statusEmpty={t("noStatus")} />
            <List title={t("followers")} text={t("followersText")} users={props.followers} setCurrentUserId={props.setCurrentUserId} emptyText={t("nobody")} statusEmpty={t("noStatus")} />
        </div>
    )
}
export default MySidebar
