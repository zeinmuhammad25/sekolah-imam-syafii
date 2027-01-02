import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { devAuthUsersPlugin } from './vite-dev-users.js'
import { devStudentAttendancePlugin } from './vite-dev-student-attendance.js'
import { devSurveyPlugin } from './vite-dev-survey.js'
import { devBosPlugin } from './vite-dev-bos.js'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), devAuthUsersPlugin(), devStudentAttendancePlugin(), devSurveyPlugin(), devBosPlugin()],
  server: {
    proxy: {
      '/api': {
        target: 'https://sekolahislamimamsyafii.web.id',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'https://sekolahislamimamsyafii.web.id',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
