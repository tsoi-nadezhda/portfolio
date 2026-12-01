import { authAPI, sessionToken } from "../api/api"
import { stopPlayback } from "./music_reducer"
import { setCurrentUserId } from "./users_reducer"
const SET_USER_DATA = "SET_USER_DATA";
const UNSET_USER_DATA = "UNSET_USER_DATA";
const SET_AUTH_ERROR = "SET_AUTH_ERROR";
const SET_PENDING_EMAIL = "SET_PENDING_EMAIL";
export const setAuthUserData = (userId, email, login, name) => ({ type: SET_USER_DATA, data: { userId, email, login, name } });
export const unsetAuthUserData = () => ({ type: UNSET_USER_DATA, data: {} });
export const clearAuthError = () => ({ type: SET_AUTH_ERROR, error: null });
export const clearPendingEmail = () => ({ type: SET_PENDING_EMAIL, email: null });
const authError = (response) => (response.data.messages && response.data.messages[0]) || "Something went wrong"
export const getAuthUserData = () => (dispatch) => {
   return authAPI.me().then((response) => {
      if (response.data.resultCode === 0) {
         let { email, id, login, name } = { ...response.data.data }
         dispatch(setAuthUserData(id, email, login, name))
         return true
      }
      return false
   })
}
const keepSession = (dispatch, response, rememberMe) => {
   sessionToken.save(response.data.data && response.data.data.token, rememberMe)
   return dispatch(getAuthUserData()).then((signedIn) => {
      if (!signedIn) {
         dispatch({ type: SET_AUTH_ERROR, error: "Cannot keep the session on this device" })
      }
   })
}
export const logIn = (email, password, rememberMe) => (dispatch) => {
   dispatch({ type: SET_AUTH_ERROR, error: null })
   return authAPI.logIn(email, password, rememberMe).then((response) => {
      if (response.data.resultCode === 0) {
         return keepSession(dispatch, response, rememberMe)
      }
      dispatch({ type: SET_AUTH_ERROR, error: authError(response) })
   }).catch(() => {
      dispatch({ type: SET_AUTH_ERROR, error: "Cannot reach the server" })
   })
}
export const signUp = (name, email, password) => (dispatch) => {
   dispatch({ type: SET_AUTH_ERROR, error: null })
   return authAPI.signUp(name, email, password).then((response) => {
      if (response.data.resultCode === 0 && response.data.data.pending) {
         dispatch({
            type: SET_PENDING_EMAIL,
            email: response.data.data.email,
            mailed: response.data.data.mailed
         })
         return
      }
      dispatch({ type: SET_AUTH_ERROR, error: authError(response) })
   }).catch(() => {
      dispatch({ type: SET_AUTH_ERROR, error: "Cannot reach the server" })
   })
}
export const confirmEmail = (email, code) => (dispatch) => {
   dispatch({ type: SET_AUTH_ERROR, error: null })
   return authAPI.confirmEmail(email, code).then((response) => {
      if (response.data.resultCode === 0) {
         dispatch({ type: SET_PENDING_EMAIL, email: null })
         return keepSession(dispatch, response, true)
      }
      dispatch({ type: SET_AUTH_ERROR, error: authError(response) })
   }).catch(() => {
      dispatch({ type: SET_AUTH_ERROR, error: "Cannot reach the server" })
   })
}
export const confirmToken = (token) => (dispatch) => {
   dispatch({ type: SET_AUTH_ERROR, error: null })
   return authAPI.confirmToken(token).then((response) => {
      if (response.data.resultCode === 0) {
         return keepSession(dispatch, response, true)
      }
      dispatch({ type: SET_AUTH_ERROR, error: authError(response) })
   }).catch(() => {
      dispatch({ type: SET_AUTH_ERROR, error: "Cannot reach the server" })
   })
}
export const clearLocalSession = () => (dispatch) => {
   sessionToken.clear()
   dispatch(stopPlayback())
   dispatch(unsetAuthUserData())
   dispatch(setCurrentUserId(null))
}
export const logOut = () => async (dispatch) => {
   dispatch(stopPlayback())
   try {
      const response = await authAPI.logOut()

      if (response.data.resultCode !== 0) {
         dispatch({
            type: SET_AUTH_ERROR,
            error: authError(response)
         })
         return false
      }

      sessionToken.clear()
      dispatch(unsetAuthUserData())
      dispatch(setCurrentUserId(null))
      return true
   } catch {
      dispatch({
         type: SET_AUTH_ERROR,
         error: "Не удалось выйти. Попробуйте ещё раз."
      })
      return false
   }
}
let initialState = {
   userId: null,
   email: null,
   login: null,
   name: null,
   isAuth: false,
   error: null,
   pendingEmail: null,
   mailSent: false
};
const authReducer = (state = initialState, action) => {
   switch (action.type) {
      case SET_USER_DATA: {
         return {
            ...state,
            ...action.data,
            isAuth: true,
            error: null
         };
      }
      case UNSET_USER_DATA: {
         return {
            userId: null,
            email: null,
            login: null,
            name: null,
            isAuth: false,
            error: null,
            pendingEmail: null,
            mailSent: false
         };
      }
      case SET_PENDING_EMAIL: {
         return {
            ...state,
            pendingEmail: action.email,
            mailSent: Boolean(action.mailed),
            error: null
         };
      }
      case SET_AUTH_ERROR: {
         return {
            ...state,
            error: action.error
         };
      }
      default: return state;
   }
};
export default authReducer;
