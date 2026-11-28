import { createContext, useReducer, useEffect } from "react";

export const UserStateContext = createContext();
export const UserDispatchContext = createContext();

const reducer = (state, action) => {
  switch (action.type) {
    case "LOGIN": {
      return { ...state, isAuth: true };
    }
    case "LOGOUT": {
      return { isAuth: false, profile: null };
    }
    case "PROFILE_UPDATED": {
      return { ...state, profile: action.profile };
    }
    default: {
      throw new Error("Unhandled action type.");
    }
  }
};

const UserProvider = ({ children, isAuthenticated }) => {
  const [state, dispatch] = useReducer(reducer, {
    isAuth: isAuthenticated,
    profile: null,
  });

  useEffect(() => {
    if (isAuthenticated === undefined) return;
    if (isAuthenticated) {
      dispatch({ type: "LOGIN" });
    } else {
      dispatch({ type: "LOGOUT" });
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!state.isAuth) return undefined;

    let isCurrent = true;
    fetch(`${process.env.NEXT_PUBLIC_API || "http://localhost:8080"}/users/account`, {
      credentials: "include",
    })
      .then((response) => {
        if ([401, 404].includes(response.status) && isCurrent) dispatch({ type: "LOGOUT" });
        if (!response.ok) throw new Error("Profile request failed");
        return response.json();
      })
      .then((profile) => {
        if (isCurrent) {
          dispatch({
            type: "PROFILE_UPDATED",
            profile: {
              name: profile.name,
              email: profile.email,
              profileImage: profile.profileImage || null,
            },
          });
        }
      })
      .catch(() => {});

    return () => {
      isCurrent = false;
    };
  }, [state.isAuth]);

  return (
    <UserStateContext.Provider value={state}>
      <UserDispatchContext.Provider value={dispatch}>
        {children}
      </UserDispatchContext.Provider>
    </UserStateContext.Provider>
  );
};

export default UserProvider;
