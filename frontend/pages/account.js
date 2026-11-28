import { useContext, useRef, useState } from "react";
import { hasAuthToken } from "../utils/auth";

import { UserDispatchContext } from "../context/UserContext";
import Input from "../components/input";
import Notice from "../components/notice";
import styles from "../styles/auth.module.scss";

const fields = [
  { id: "name", type: "text", label: "Nome", required: true, autoComplete: "name" },
  { id: "email", type: "email", label: "E-mail", required: true, autoComplete: "email" },
  {
    id: "password",
    type: "password",
    label: "Nova senha (opcional)",
    required: false,
    minLength: 8,
    pattern: "(?=.*[^A-Za-z0-9\\s]).{8,}",
    title: "Use no mínimo 8 caracteres e inclua um caractere especial.",
    autoComplete: "new-password",
  },
];

const AccountPage = ({ user }) => {
  const resetNotice = { type: "", message: "" };
  const dispatch = useContext(UserDispatchContext);
  const fileInput = useRef(null);
  const [notice, setNotice] = useState(resetNotice);
  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    password: "",
  });
  const [profileImage, setProfileImage] = useState(user?.profileImage || null);
  const [profileImageChanged, setProfileImageChanged] = useState(false);

  const handleInputChange = (id, value) => {
    setFormData((current) => ({ ...current, [id]: value }));
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setNotice({ type: "ERROR", message: "Escolha uma imagem PNG, JPEG ou WebP." });
      return;
    }
    if (file.size > 512 * 1024) {
      setNotice({ type: "ERROR", message: "A imagem deve ter no máximo 512 KB." });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setProfileImage(reader.result);
      setProfileImageChanged(true);
      setNotice(resetNotice);
    };
    reader.onerror = () => {
      setNotice({ type: "ERROR", message: "Não foi possível ler essa imagem." });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setNotice(resetNotice);
    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        ...(profileImageChanged ? { profileImage } : {}),
      };
      const response = await fetch(`${process.env.NEXT_PUBLIC_API || "http://localhost:8080"}/users/account`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || data.errCode) {
        setNotice({ type: "ERROR", message: data.message || "Não foi possível salvar as alterações." });
        return;
      }

      setFormData((current) => ({ ...current, name: data.name, email: data.email, password: "" }));
      setProfileImage(data.profileImage || null);
      setProfileImageChanged(false);
      dispatch({
        type: "PROFILE_UPDATED",
        profile: { name: data.name, email: data.email, profileImage: data.profileImage || null },
      });
      setNotice({ type: "SUCCESS", message: "Alterações salvas." });
    } catch (error) {
      setNotice({ type: "ERROR", message: "Não foi possível salvar as alterações." });
    }
  };

  const initial = (formData.name || user?.name || "U").trim().charAt(0).toUpperCase();

  return (
    <section className={styles.shell}>
      <aside className={styles.aside}>
        <img className={styles.asideMark} src="/brand-reference.svg" alt="" />
        <blockquote className={styles.asideQuote}>Seu espaço, do seu jeito.</blockquote>
      </aside>
      <div className={styles.formPanel}>
        <div className={styles.eyebrow}>PREFERÊNCIAS</div>
        <h1 className={styles.heading}>Minha conta</h1>
        <p className={styles.intro}>Atualize seus dados de acesso e sua foto de perfil.</p>

        <div className={styles.profileEditor}>
          <div className={styles.avatarPreview} aria-label="Prévia da foto de perfil">
            {profileImage ? <img src={profileImage} alt="Foto de perfil" /> : <span>{initial}</span>}
          </div>
          <div className={styles.photoActions}>
            <input
              ref={fileInput}
              className={styles.fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label="Escolher foto de perfil"
              onChange={handlePhotoChange}
            />
            <button type="button" className={styles.photoButton} onClick={() => fileInput.current?.click()}>
              Escolher foto
            </button>
            {profileImage && (
              <button
                type="button"
                className={styles.removePhotoButton}
                onClick={() => {
                  setProfileImage(null);
                  setProfileImageChanged(true);
                  setNotice(resetNotice);
                }}
              >
                Remover
              </button>
            )}
            <span className={styles.photoHint}>PNG, JPEG ou WebP · até 512 KB</span>
          </div>
        </div>

        <form className={styles.form} id="account" method="post" onSubmit={handleSubmit}>
          {fields.map((field) => (
            <Input
              key={field.id}
              formId="account"
              {...field}
              value={formData[field.id]}
              setValue={(value) => handleInputChange(field.id, value)}
            />
          ))}
          <p className={styles.fieldHint}>A nova senha deve ter pelo menos 8 caracteres e incluir um símbolo especial.</p>
          {notice.message && <Notice status={notice.type} mini>{notice.message}</Notice>}
          <button type="submit">Salvar alterações</button>
        </form>
      </div>
    </section>
  );
};

export const getServerSideProps = async (context) => {
  if (!hasAuthToken(context)) {
    return { redirect: { destination: "/login", permanent: false } };
  }

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API || "http://localhost:8080"}/users/account`, {
      method: "GET",
      credentials: "include",
      headers: { Cookie: context.req?.headers.cookie || "" },
    });
    if (response.status === 401) return { redirect: { destination: "/login?expired=1", permanent: false } };
    if (!response.ok) return { props: { user: null } };
    const data = await response.json();
    return {
      props: {
        user: {
          name: data.name || "",
          email: data.email || "",
          profileImage: data.profileImage || null,
        },
      },
    };
  } catch (error) {
    return { props: { user: null } };
  }
};

export default AccountPage;
