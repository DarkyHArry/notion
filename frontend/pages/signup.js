import { API_URL } from "../utils/api";
import { useState, useContext } from "react";
import { useRouter } from "next/router";
import { isAuthenticatedOnServer } from "../utils/auth";

import { UserDispatchContext } from "../context/UserContext";
import Input from "../components/input";
import Notice from "../components/notice";
import styles from "../styles/auth.module.scss";

const form = {
  id: "signup",
  inputs: [
    {
      id: "name",
      type: "text",
      label: "Nome",
      required: true,
      value: "",
    },
    {
      id: "email",
      type: "email",
      label: "E-mail",
      required: true,
      value: "",
    },
    {
      id: "password",
      type: "password",
      label: "Senha",
      required: true,
      minLength: 8,
      pattern: "(?=.*[^A-Za-z0-9\\s]).{8,}",
      title: "Use no mínimo 8 caracteres e inclua um caractere especial.",
      autoComplete: "new-password",
      value: "",
    },
  ],
  submitButton: {
    type: "submit",
    label: "Criar conta",
  },
};

const SignupPage = () => {
  const RESET_NOTICE = { type: "", message: "" };
  const [notice, setNotice] = useState(RESET_NOTICE);
  const dispatch = useContext(UserDispatchContext);
  const router = useRouter();

  const values = {};
  form.inputs.forEach((input) => (values[input.id] = input.value));
  const [formData, setFormData] = useState(values);

  const handleInputChange = (id, value) => {
    setFormData({ ...formData, [id]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice(RESET_NOTICE);
    try {
      const response = await fetch(
        `${API_URL}/users/signup`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            password: formData.password,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok || data.errCode) {
        setNotice({ type: "ERROR", message: data.message });
      } else {
        dispatch({ type: "LOGIN" });
        setNotice({
          type: "SUCCESS",
          message: "Conta criada. Você será redirecionado para suas páginas.",
        });
        setTimeout(() => {
          router.push("/pages");
        }, 4000);
      }
    } catch (err) {
      console.log(err);
      setNotice({ type: "ERROR", message: "Não foi possível criar sua conta. Confira se o backend está em execução e tente novamente." });
      dispatch({ type: "LOGOUT" });
    }
  };

  return (
    <section className={styles.shell}>
      <aside className={styles.aside}>
        <img className={styles.asideMark} src="/brand-reference.svg" alt="" />
        <blockquote className={styles.asideQuote}>Toda grande organização começa com uma página.</blockquote>
      </aside>
      <div className={styles.formPanel}>
        <div className={styles.eyebrow}>SEU ESPAÇO COMEÇA AQUI</div>
        <h1 className={styles.heading}>Crie sua conta</h1>
        <p className={styles.intro}>Guarde seus projetos e ideias em um espaço só seu.</p>
      <form className={styles.form} id={form.id} method="post" onSubmit={handleSubmit}>
        {form.inputs.map((input, key) => (
          <Input
            key={key}
            formId={form.id}
            id={input.id}
            type={input.type}
            label={input.label}
            required={input.required}
            minLength={input.minLength}
            pattern={input.pattern}
            title={input.title}
            autoComplete={input.autoComplete}
            value={formData[input.id]}
            setValue={(value) => handleInputChange(input.id, value)}
          />
        ))}
        <p className={styles.fieldHint}>Use pelo menos 8 caracteres e inclua um símbolo especial, como !, @ ou #.</p>
        {notice.message && (
          <Notice status={notice.type} mini>
            {notice.message}
          </Notice>
        )}
        <button type={form.submitButton.type}>{form.submitButton.label}</button>
      </form>
      <p className={styles.footnote}>Já tem uma conta? <a href="/login">Entrar</a></p>
      </div>
    </section>
  );
};

export const getServerSideProps = async (context) => {
  const token = await isAuthenticatedOnServer(context);
  const res = context.res;
  if (token) {
    return { redirect: { destination: "/account", permanent: false } };
  }
  return { props: {} };
};

export default SignupPage;
