import { Global, Module } from '@nestjs/common';
import { CryptographyService } from './cryptography.service';
import { CRYPTO_PROVIDER } from './interfaces/crypto-provider.interface';
import { KeyManagementService } from './key-management.service';
import { OpenSslPqcProvider } from './providers/openssl-pqc.provider';

@Global()
@Module({
  providers: [
    OpenSslPqcProvider,
    {
      provide: CRYPTO_PROVIDER,
      useExisting: OpenSslPqcProvider,
    },
    KeyManagementService,
    CryptographyService,
  ],
  exports: [CRYPTO_PROVIDER, KeyManagementService, CryptographyService],
})
export class CryptographyModule {}
