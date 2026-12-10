import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { devAuthUsersPlugin } from './vite-dev-users.js'
import { devStudentAttendancePlugin } from './vite-dev-student-attendance.js'
import { devSurveyPlugin } from './vite-dev-survey.js'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), devAuthUsersPlugin(), devStudentAttendancePlugin(), devSurveyPlugin()],
  server: {
    proxy: {
      '/api': {
        target: 'https://sekolah-imam-syafii.pages.dev',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'https://sekolah-imam-syafii.pages.dev',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
