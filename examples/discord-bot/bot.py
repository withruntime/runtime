import os

import discord
from discord import app_commands

client = discord.Client(intents=discord.Intents.default())
commands = app_commands.CommandTree(client)


@commands.command(description="Says hello")
async def hello(interaction: discord.Interaction):
    await interaction.response.send_message(f"Hello, {interaction.user.mention}!")


@client.event
async def on_ready():
    await commands.sync()
    print(f"Online as {client.user}", flush=True)


client.run(os.environ["DISCORD_TOKEN"])
