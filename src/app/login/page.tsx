import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { demoLoginAction, loginAction } from "@/lib/platform-actions";

export default function LoginPage() {
  return (
    <div className="login-atelier">
      <div className="login-atelier-copy">
        <p className="home-kicker">Business OS</p>
        <h1>Open the company.</h1>
        <p>A private room for sales, stock, people, and money. Start with a finished showroom, or set up your own.</p>
      </div>
      <div className="login-card">
        <p className="home-kicker">Enter</p>
        <h2 className="font-serif text-4xl">Sign in</h2>
        <div className="login-demos">
          <form action={demoLoginAction}>
            <input type="hidden" name="account" value="cedar" />
            <button className="demo-choice" type="submit">
              <span>Cedar & Co. Furniture</span>
              <small>Showroom · Maya Chen</small>
            </button>
          </form>
          <form action={demoLoginAction}>
            <input type="hidden" name="account" value="northwind" />
            <button className="demo-choice" type="submit">
              <span>Northwind Market</span>
              <small>Neighborhood retail</small>
            </button>
          </form>
        </div>
        <div className="login-divider">or use an email</div>
        <ActionForm action={loginAction} submitLabel="Sign in">
          <Field label="Email">
            <input className={inputClass} name="email" type="email" required />
          </Field>
          <Field label="Password">
            <input className={inputClass} name="password" type="password" required />
          </Field>
        </ActionForm>
        <p className="login-foot">
          New business? <Link href="/setup">Start setup</Link>
        </p>
      </div>
    </div>
  );
}
