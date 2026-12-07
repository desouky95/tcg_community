import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { defineConfig, services } from '@adonisjs/drive'

const defaultDisk = env.get('API_DRIVE_DISK')
const accessKeyId = env.get('API_DO_SPACE_ACCESS_KEY')
const secretAccessKey = env.get('API_DO_SPACE_SECRET_KEY')?.release()
const region = env.get('API_DO_SPACE_REGION')
const bucket = env.get('API_DO_SPACE_BUCKET')
const endpoint = env.get('API_DO_SPACE_ENDPOINT')
const spaces =
  accessKeyId && secretAccessKey && region && bucket && endpoint
    ? services.s3({
        credentials: { accessKeyId, secretAccessKey },
        region,
        bucket,
        endpoint,
        visibility: 'private',
      })
    : undefined

if (defaultDisk === 'spaces' && !spaces) {
  throw new Error('API_DRIVE_DISK=spaces requires all API_DO_SPACE_* settings')
}

const driveConfig = defineConfig({
  default: defaultDisk,

  /**
   * The services object can be used to configure multiple file system
   * services each using the same or a different driver.
   */
  services: {
    ...(spaces ? { spaces } : {}),
    fs: services.fs({
      location: app.makePath('storage'),
      serveFiles: true,
      routeBasePath: '/uploads',
      visibility: 'public',
    }),
  },
})

export default driveConfig

declare module '@adonisjs/drive/types' {
  export interface DriveDisks extends InferDriveDisks<typeof driveConfig> {}
}
