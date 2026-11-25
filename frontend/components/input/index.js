import styles from "./styles.module.scss";

const Input = ({
  formId,
  id,
  type,
  label,
  required,
  value,
  setValue,
  minLength,
  pattern,
  title,
  autoComplete,
}) => {
  return (
    <div className={styles.inputWrapper}>
      <label form={formId} htmlFor={id}>
        {label}
      </label>
      <input
        form={formId}
        id={id}
        name={id}
        type={type}
        required={required}
        minLength={minLength}
        pattern={pattern}
        title={title}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </div>
  );
};

export default Input;
