import React from 'react'
import { NavLink } from 'react-router-dom';
import { useLang } from "../../lang/language"
import s from "./Header.module.css"
const Header = (props) => {
  const { t } = useLang()
  return <header className={props.state.isAuth ? s.header : `${s.header} ${s.guest}`}>
    <img alt="header" src="https://static.vecteezy.com/packs/media/components/global/search-explore-nav/img/vectors/term-bg-1-666de2d941529c25aa511dc18d727160.jpg"></img>
    <div className={s.loginBlock}>
      {props.state.isAuth ?
        <div>{props.state.name || props.state.login} <button onClick={props.state.logOut}> {t("logout")} </button></div>
        : <NavLink to={'/login'}>{t("signIn")}</NavLink>}

    </div>
  </header>;
}
export default Header;