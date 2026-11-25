import { useState } from "react";
import { hasAuthToken } from "../utils/auth";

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
      label: "Nova senha (opcional)",
      required: false,
      value: "",
    },
  ],
  submitButton: {
    type: "submit",
    label: "Salvar alterações",
  },
};

const AccountPage = ({ user }) => {
  const RESET_NOTICE = { type: "", message: "" };
  const [notice, setNotice] = useState(RESET_NOTICE);
  const values = {
    [form.inputs[0].id]: user ? user.name : form.inputs[0].value,
    [form.inputs[1].id]: user ? user.email : form.inputs[1].value,
    [form.inputs[2].id]: form.inputs[2].value,
  };
  const [formData, setFormData] = useState(values);

  const handleInputChange = (id, value) => {
    setFormData({ ...formData, [id]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice(RESET_NOTICE);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API}/users/account`,
        {
          method: "PUT",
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
      if (data.errCode) {
        setNotice({ type: "ERROR", message: data.message });
      } else {
        setNotice({ type: "SUCCESS", message: "Alterações salvas." });
      }
    } catch (err) {
      console.log(err);
      setNotice({ type: "ERROR", message: "Não foi possível salvar as alterações." });
    }
  };

  return (
    <section className={styles.shell}>
      <aside className={styles.aside}>
        <span className={styles.asideMark} aria-hidden="true">n</span>
        <blockquote className={styles.asideQuote}>Seu espaço, do seu jeito.</blockquote>
        <span className={styles.asideNote}>Dados de perfil salvos localmente.</span>
      </aside>
      <div className={styles.formPanel}>
      <div className={styles.eyebrow}>PREFERÊNCIAS</div>
      <h1 className={styles.heading}>Minha conta</h1>
      <p className={styles.intro}>Atualize seus dados de acesso.</p>
      <form className={styles.form} id={form.id} method="post" onSubmit={handleSubmit}>
        {form.inputs.map((input, key) => {
          return (
            <Input
              key={key}
              formId={form.id}
              id={input.id}
              type={input.type}
              label={input.label}
              required={input.required}
              value={formData[input.id]}
              setValue={(value) => handleInputChange(input.id, value)}
            />
          );
        })}
        {notice.message && (
          <Notice status={notice.type} mini>
            {notice.message}
          </Notice>
        )}
        <button type={form.submitButton.type}>{form.submitButton.label}</button>
      </form>
      </div>
    </section>
  );
};

export const getServerSideProps = async (context) => {
  const token = hasAuthToken(context);
  const req = context.req;

  if (!token) {
    return { redirect: { destination: "/login", permanent: false } };
  }

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API}/users/account`,
      {
        method: "GET",
        credentials: "include",
        // Forward the authentication cookie to the backend
        headers: {
          "Content-Type": "application/json",
          Cookie: req ? req.headers.cookie : undefined,
        },
      }
    );
    const data = await response.json();
    return {
      props: { user: { name: data.name, email: data.email } },
    };
  } catch (err) {
    console.log(err);
    return { props: {} };
  }
};

export default AccountPage;
