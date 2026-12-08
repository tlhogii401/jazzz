const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");
const loginButton = document.getElementById("login-button");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        loginButton.disabled = true;
        loginMessage.textContent = "Signing in...";

        try {
            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) {
                throw error;
            }

            const { data: isAdmin, error: adminError } =
                await supabaseClient.rpc("is_admin");

            if (adminError) {
                await supabaseClient.auth.signOut();
                throw adminError;
            }

            if (isAdmin !== true) {
                await supabaseClient.auth.signOut();
                throw new Error("You do not have administrator access.");
            }

            loginMessage.textContent = "Login successful.";

            window.location.href = "dashboard.html";

        } catch (error) {
            loginMessage.textContent = error.message;
            loginButton.disabled = false;
        }
    });
}
