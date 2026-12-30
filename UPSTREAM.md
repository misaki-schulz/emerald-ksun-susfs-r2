# Исходные компоненты

## KernelSU Next v3.4.2

- [Релиз](https://github.com/KernelSU-Next/KernelSU-Next/releases/tag/v3.4.2).
- [Исходное дерево](https://github.com/KernelSU-Next/KernelSU-Next/tree/v3.4.2).
- [Архив исходников](https://github.com/KernelSU-Next/KernelSU-Next/archive/refs/tags/v3.4.2.tar.gz).
- [Исходники SUSFS LKM](https://github.com/KernelSU-Next/KernelSU-Next/tree/v3.4.2/kernel/susfs).
- [Официальная процедура сборки SUSFS](https://github.com/KernelSU-Next/KernelSU-Next/blob/v3.4.2/.github/workflows/ddk-lkm-susfs.yml).

Используется официальный `android16-6.12_susfs_guard_lkm.ko`.
Его SHA-256 равен
`4599d9e1fa0f47c81de7bbb04480a0c7816c3f0244374be58e95c0f4b77058cb`.

Штатный daemon ksud извлекается из `lib/arm64-v8a/libksud.so`
официального APK `KernelSU_Next_v3.4.2_33355-release.apk`.
SHA-256 APK равен
`774a5511f7034a4930e881114e202319cbdc34c5aaaa5c7c6b6d2902364e4c58`.
SHA-256 извлечённого ksud равен
`7794fb0546955e10b3b61a2771b325d52e47ac1d4702970c9a46e3b1667db042`.

Для компиляции SUSFS из исходников нужны Linux и Android DDK.
Официальный workflow задаёт DDK release 20260828 и выполняет
`make -C "$KDIR" M="$PWD" ARCH=arm64 CC=clang LLVM=1 LLVM_IAS=1 modules`.
Скрипт сборки образа использует готовый официальный модуль, исходники
которого доступны по ссылкам выше.

Полное исходное дерево ядра конкретного порта One UI не входит в проект.
Файлы прошивки и журналы устройства в публичный репозиторий не включены.

## LZ4 v1.12.0

- [Релиз](https://github.com/lz4/lz4/releases/tag/v1.12.0).
- [Исходники](https://github.com/lz4/lz4/tree/v1.12.0).

SHA-256 официального `lz4_win64_v1_12_0.zip` равен
`afd1c07c5ee0affedcd5b5e91f77b896797daaaac259480205bdbb7199179496`.
Используется формат legacy с параметрами `-l -9`.
