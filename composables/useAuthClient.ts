import { createAuthClient } from 'better-auth/vue'
import { emailOTPClient } from 'better-auth/client/plugins'
export const useAuthClient = () => createAuthClient({ baseURL: useRequestURL().origin, plugins: [emailOTPClient()] })
