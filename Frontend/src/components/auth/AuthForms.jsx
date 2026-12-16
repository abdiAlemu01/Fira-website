import { useState } from "react";
import { EyeIcon, EyeOffIcon, LogInIcon, UserPlusIcon } from "lucide-react";
import { getErrorMessage } from "../../api/client";
import { LABELS } from "../../constants/labels";
import { useLogin, useRegister } from "../../hooks/useAuth";

const PHONE_PATTERN = /^\+?[\d\s()-]+$/;

const validatePhone = (phone) => {
  const digits = phone.replace(/\D/g, "");
  return PHONE_PATTERN.test(phone.trim()) && digits.length >= 9 && digits.length <= 15;
};

function Field({ label, error, hint, children }) {
  return (
    <label className="form-control w-full">
      <div className="label py-1">
        <span className="label-text font-medium">{label}</span>
      </div>
      {children}
      {(error || hint) && (
        <div className="label py-1">
          <span className={`label-text-alt ${error ? "text-error" : "text-base-content/60"}`}>{error || hint}</span>
        </div>
      )}
    </label>
  );
}

function PasswordInput({ value, onChange, invalid, autoComplete }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        className={`input input-bordered w-full pr-12 ${invalid ? "input-error" : ""}`}
        placeholder={LABELS.passwordPlaceholder}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        aria-invalid={invalid}
      />
      <button
        type="button"
        className="btn btn-ghost btn-sm btn-circle absolute right-2 top-1/2 -translate-y-1/2"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? LABELS.hidePassword : LABELS.showPassword}
      >
        {visible ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
      </button>
    </div>
  );
}

function LoginForm({ onSuccess }) {
  const login = useLogin();
  const [form, setForm] = useState({ phoneNumber: "", password: "" });
  const [errors, setErrors] = useState({});

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {
      phoneNumber: form.phoneNumber.trim() ? null : LABELS.required,
      password: form.password.trim() ? null : LABELS.required,
    };
    setErrors(nextErrors);
    if (nextErrors.phoneNumber || nextErrors.password) return;
    login.mutate(form, { onSuccess });
  };

  const serverError =
    login.error && (login.error.response?.status === 401 ? LABELS.loginFailed : getErrorMessage(login.error));

  return (
    <form onSubmit={handleSubmit} className="space-y-2" noValidate>
      <Field label={LABELS.phoneLabel} error={errors.phoneNumber}>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          className={`input input-bordered w-full ${errors.phoneNumber ? "input-error" : ""}`}
          placeholder={LABELS.phonePlaceholder}
          value={form.phoneNumber}
          onChange={(e) => setForm((f) => ({ ...f, phoneNumber: e.target.value }))}
        />
      </Field>
      <Field label={LABELS.passwordLabel} error={errors.password}>
        <PasswordInput
          value={form.password}
          invalid={Boolean(errors.password)}
          autoComplete="current-password"
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
        />
      </Field>
      {serverError && <div role="alert" className="alert alert-error text-sm py-2">{serverError}</div>}
      <button type="submit" className="btn btn-primary w-full mt-2" disabled={login.isPending}>
        {login.isPending ? <span className="loading loading-spinner loading-sm" /> : <LogInIcon className="size-4" />}
        {LABELS.signIn}
      </button>
    </form>
  );
}

function RegisterForm({ onSuccess }) {
  const register = useRegister();
  const [form, setForm] = useState({ fullName: "", phoneNumber: "", password: "" });
  const [errors, setErrors] = useState({});

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {
      fullName: form.fullName.trim().length >= 2 ? null : LABELS.nameTooShort,
      phoneNumber: validatePhone(form.phoneNumber) ? null : LABELS.invalidPhone,
      password: form.password.trim().length >= 6 ? null : LABELS.passwordTooShort,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    register.mutate(form, { onSuccess });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2" noValidate>
      <Field label={LABELS.fullNameLabel} error={errors.fullName}>
        <input
          type="text"
          autoComplete="name"
          className={`input input-bordered w-full ${errors.fullName ? "input-error" : ""}`}
          placeholder={LABELS.fullNamePlaceholder}
          value={form.fullName}
          onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
        />
      </Field>
      <Field label={LABELS.phoneLabel} error={errors.phoneNumber}>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          className={`input input-bordered w-full ${errors.phoneNumber ? "input-error" : ""}`}
          placeholder={LABELS.phonePlaceholder}
          value={form.phoneNumber}
          onChange={(e) => setForm((f) => ({ ...f, phoneNumber: e.target.value }))}
        />
      </Field>
      <Field label={LABELS.passwordLabel} error={errors.password} hint={LABELS.passwordHint}>
        <PasswordInput
          value={form.password}
          invalid={Boolean(errors.password)}
          autoComplete="new-password"
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
        />
      </Field>
      {register.error && (
        <div role="alert" className="alert alert-error text-sm py-2">{getErrorMessage(register.error)}</div>
      )}
      <button type="submit" className="btn btn-primary w-full mt-2" disabled={register.isPending}>
        {register.isPending ? <span className="loading loading-spinner loading-sm" /> : <UserPlusIcon className="size-4" />}
        {LABELS.register}
      </button>
    </form>
  );
}

// Sign-in / registration with a tab switch. `mode` can be controlled by the parent.
function AuthForms({ mode, onModeChange, onSuccess }) {
  const isLogin = mode === "login";
  return (
    <div>
      <div role="tablist" className="tabs tabs-boxed mb-4">
        <button type="button" role="tab" aria-selected={isLogin} className={`tab flex-1 ${isLogin ? "tab-active" : ""}`} onClick={() => onModeChange("login")}>
          {LABELS.signIn}
        </button>
        <button type="button" role="tab" aria-selected={!isLogin} className={`tab flex-1 ${!isLogin ? "tab-active" : ""}`} onClick={() => onModeChange("register")}>
          {LABELS.register}
        </button>
      </div>
      <p className="text-sm text-base-content/70 mb-2">{isLogin ? LABELS.signInSubtitle : LABELS.registerSubtitle}</p>
      {isLogin ? <LoginForm onSuccess={onSuccess} /> : <RegisterForm onSuccess={onSuccess} />}
      <p className="text-sm text-center mt-4 text-base-content/70">
        {isLogin ? LABELS.noAccount : LABELS.haveAccount}{" "}
        <button type="button" className="link link-primary font-medium" onClick={() => onModeChange(isLogin ? "register" : "login")}>
          {isLogin ? LABELS.register : LABELS.signIn}
        </button>
      </p>
    </div>
  );
}

export default AuthForms;
